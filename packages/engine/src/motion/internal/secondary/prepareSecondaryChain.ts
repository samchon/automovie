import type {
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMathRotation } from "../../../math/internal/AutoMovieEngineMathRotation";
import { dampedOscillator } from "./dampedOscillator";
import { projectSecondaryCollider } from "./projectSecondaryCollider";

/*
 * Prepare a dangling chain's response to its anchor once, then read its pose
 * at any second.
 *
 * Each segment's tip is a mass on an isotropic spring to its rigid carriage on
 * the anchor, expressed in the centre space: its displacement `e` from that
 * carriage obeys `e'' + 2ζω e' + ω² e = g - a`, where `a` is the carriage's
 * acceleration in the centre space and `g` the segment's extra gravity there,
 * the frame's own motion ignored as Godot's spring-bone centre space does
 * (scene/3d/spring_bone_simulator_3d.cpp, MIT). Every segment is driven by its
 * own carriage on the anchor, not by the segment before it, so each is one
 * linear oscillator with an exact solution.
 *
 * The carriage is read at evenly spaced knots, at least four, and its
 * acceleration taken from them by second differences, central inside and
 * four-point one-sided at the two ends; both are exact for a cubic path. The
 * drive is linear between knots, so each interval's response is exact
 * (`dampedOscillator`), and the knot states are propagated once here. A read
 * evaluates only the interval it falls in from its knot state, so the pose is a
 * function of the second alone, the same for any read rate or order. The chain
 * starts at rest at `from`, settled under its gravity alone as if its anchor
 * had been still before, so a standing start swings from its carriage; before
 * `from` it holds that state, and after `to` it settles under its gravity
 * alone, as if the anchor had stopped there.
 *
 * A read lays each tip at its carriage plus the displacement, puts it back at
 * the segment's length from the segment's base, which is the previous
 * segment's displayed tip, and resolves the colliders in order on that length
 * sphere (`projectSecondaryCollider`). A later collider can push a tip back
 * into an earlier one where both reach the same segment; each single collider
 * is cleared.
 */
export function prepareSecondaryChain(
  props: IAutoMovieSecondaryChain.IProps,
  step: number,
): IAutoMovieSecondaryChain.ISuccess | IAutoMovieSecondaryChain.IFailure {
  if (props.to <= props.from)
    return refuse("the interval must end after it starts");
  if (step <= 0) return refuse("the knot step must be positive");
  let previous: IAutoMovieVector3 = props.root;
  for (let index: number = 0; index < props.joints.length; ++index) {
    const joint: IAutoMovieSecondaryChain.IJoint = props.joints[index]!;
    if (joint.frequency <= 0)
      return refuse(`joint ${index} needs a positive natural frequency`);
    if (joint.damping < 0)
      return refuse(`joint ${index} needs a nonnegative damping ratio`);
    if (AutoMovieEngineVector3.distance(joint.tip, previous) === 0)
      return refuse(`joint ${index} needs a positive length`);
    previous = joint.tip;
  }

  const count: number = Math.max(
    INTERVALS,
    Math.ceil((props.to - props.from) / step),
  );
  const spacing: number = (props.to - props.from) / count;
  function time(knot: number): number {
    return knot === count ? props.to : props.from + knot * spacing;
  }
  const centreAt: (seconds: number) => IAutoMovieTransform =
    props.centre ?? world;
  const anchors: IAutoMovieTransform[] = [];
  const centres: IAutoMovieTransform[] = [];
  for (let knot: number = 0; knot <= count; ++knot) {
    anchors.push(props.anchor(time(knot)));
    centres.push(centreAt(time(knot)));
  }
  const responses: readonly IResponse[] = props.joints.map(
    (joint: IAutoMovieSecondaryChain.IJoint): IResponse =>
      respond(joint, anchors, centres, count, time),
  );

  /*
   * One segment's displacement from its carriage, centre space, at a second.
   */
  function displacement(
    response: IResponse,
    seconds: number,
  ): IAutoMovieVector3 {
    if (seconds <= props.from) return response.states[0]!.value;
    if (seconds >= props.to)
      return dampedOscillator(
        response.states[count]!,
        response.settle,
        ZERO,
        response.omega,
        response.zeta,
        seconds - props.to,
      ).value;
    const knot: number = Math.min(
      count - 1,
      Math.floor((seconds - props.from) / spacing),
    );
    return dampedOscillator(
      response.states[knot]!,
      response.drives[knot]!,
      response.slopes[knot]!,
      response.omega,
      response.zeta,
      seconds - time(knot),
    ).value;
  }

  function sample(seconds: number): IAutoMovieSecondaryChain.IPose {
    const anchor: IAutoMovieTransform = props.anchor(seconds);
    const centre: IAutoMovieQuaternion = centreAt(seconds).rotation;
    const colliders: readonly IAutoMovieSecondaryChain.ICollider[] =
      props.colliders?.(seconds) ?? [];
    const segments: IAutoMovieSecondaryChain.ISegment[] = [];
    let base: IAutoMovieVector3 = place(anchor, props.root);
    let carriedBase: IAutoMovieVector3 = base;
    props.joints.forEach(
      (joint: IAutoMovieSecondaryChain.IJoint, index: number): void => {
        const carried: IAutoMovieVector3 = place(anchor, joint.tip);
        const rest: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          carried,
          carriedBase,
        );
        const length: number = AutoMovieEngineVector3.length(rest);
        const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            carried,
            AutoMovieEngineQuaternion.rotateVector(
              centre,
              displacement(responses[index]!, seconds),
            ),
          ),
          base,
        );
        // A free tip exactly on its base names no direction; the carriage's is kept.
        let tip: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          base,
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.length(toward) === 0 ? rest : toward,
          ),
          length,
        );
        for (const collider of colliders)
          tip = projectSecondaryCollider(
            collider,
            base,
            length,
            tip,
            joint.radius,
          );
        segments.push({
          base,
          tip,
          swing: AutoMovieEngineMathRotation.rotationBetween(
            rest,
            AutoMovieEngineVector3.subtract(tip, base),
          ),
        });
        base = tip;
        carriedBase = carried;
      },
    );
    return { segments };
  }

  return { success: true, value: { sample } };
}

/*
 * One segment's prepared oscillator: its knot drives, their slopes and its
 * state at each knot.
 */
interface IResponse {
  /*
   * Angular natural frequency, radians per second.
   */
  omega: number;

  /*
   * Damping ratio.
   */
  zeta: number;

  /*
   * The drive `g - a` at each knot, centre space, m/s².
   */
  drives: readonly IAutoMovieVector3[];

  /*
   * The drive's slope over each interval, m/s³.
   */
  slopes: readonly IAutoMovieVector3[];

  /*
   * The displacement and its rate at each knot.
   */
  states: readonly dampedOscillator.IState[];

  /*
   * The drive after the last knot, gravity alone in the last knot's centre
   * space, m/s².
   */
  settle: IAutoMovieVector3;
}

/*
 * A segment's knot drives and the states they carry it through.
 */
function respond(
  joint: IAutoMovieSecondaryChain.IJoint,
  anchors: readonly IAutoMovieTransform[],
  centres: readonly IAutoMovieTransform[],
  count: number,
  time: (knot: number) => number,
): IResponse {
  const carriage: IAutoMovieVector3[] = anchors.map(
    (anchor: IAutoMovieTransform, knot: number): IAutoMovieVector3 => {
      const centre: IAutoMovieTransform = centres[knot]!;
      return AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(centre.rotation),
        AutoMovieEngineVector3.subtract(
          place(anchor, joint.tip),
          centre.translation,
        ),
      );
    },
  );
  const pulls: IAutoMovieVector3[] = centres.map(
    (centre: IAutoMovieTransform): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(centre.rotation),
        { x: 0, y: -joint.gravity, z: 0 },
      ),
  );
  const drives: IAutoMovieVector3[] = pulls.map(
    (pull: IAutoMovieVector3, knot: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        pull,
        acceleration(carriage, knot, count, time),
      ),
  );
  const omega: number = 2 * Math.PI * joint.frequency;
  const zeta: number = joint.damping;
  const slopes: IAutoMovieVector3[] = [];
  // The chain starts at rest under its gravity alone, as if its anchor had been
  // still before, and settles under it after the last knot, as if the anchor
  // stopped there: a drive read past the interval is not the anchor's.
  const states: dampedOscillator.IState[] = [
    {
      value: AutoMovieEngineVector3.scale(pulls[0]!, 1 / (omega * omega)),
      rate: ZERO,
    },
  ];
  for (let knot: number = 0; knot < count; ++knot) {
    const tau: number = time(knot + 1) - time(knot);
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(drives[knot + 1]!, drives[knot]!),
      1 / tau,
    );
    slopes.push(slope);
    states.push(
      dampedOscillator(states[knot]!, drives[knot]!, slope, omega, zeta, tau),
    );
  }
  return { omega, zeta, drives, slopes, states, settle: pulls[count]! };
}

/*
 * The second difference of knot positions at one knot: central inside, the
 * four-point one-sided form `(2 p0 - 5 p1 + 4 p2 - p3) / h²` at either end.
 * The knots are evenly spaced but for the last interval's rounding, which the
 * first interval's spacing stands for.
 */
function acceleration(
  points: readonly IAutoMovieVector3[],
  knot: number,
  count: number,
  time: (knot: number) => number,
): IAutoMovieVector3 {
  const spacing: number = time(1) - time(0);
  const inverse: number = 1 / (spacing * spacing);
  function combine(
    weights: readonly number[],
    first: number,
    direction: 1 | -1,
  ): IAutoMovieVector3 {
    let sum: IAutoMovieVector3 = ZERO;
    weights.forEach((weight: number, offset: number): void => {
      sum = AutoMovieEngineVector3.addScaled(
        sum,
        points[first + direction * offset]!,
        weight,
      );
    });
    return AutoMovieEngineVector3.scale(sum, inverse);
  }
  if (knot === 0) return combine(ONE_SIDED, 0, 1);
  if (knot === count) return combine(ONE_SIDED, count, -1);
  return combine(CENTRAL, knot - 1, 1);
}

/*
 * A point of a frame's space in the world.
 */
function place(
  frame: IAutoMovieTransform,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: point.x * frame.scale.x,
      y: point.y * frame.scale.y,
      z: point.z * frame.scale.z,
    }),
  );
}

/*
 * The world frame, the centre space of a chain that names none.
 */
function world(): IAutoMovieTransform {
  return {
    translation: ZERO,
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * A refusal of a chain outside the oscillator's domain.
 */
function refuse(reason: string): IAutoMovieSecondaryChain.IFailure {
  return { success: false, reason };
}

/*
 * The fewest knot intervals: the four knots the one-sided second difference
 * reads.
 */
const INTERVALS: number = 3;

/*
 * Weights of the central second difference.
 */
const CENTRAL: readonly number[] = [1, -2, 1];

/*
 * Weights of the four-point one-sided second difference.
 */
const ONE_SIDED: readonly number[] = [2, -5, 4, -1];

/*
 * The zero vector, never mutated.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
