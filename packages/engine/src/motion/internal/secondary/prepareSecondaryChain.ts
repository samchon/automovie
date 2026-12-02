import type {
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { shortestArcBetween } from "../../../math/internal/shortestArcBetween";
import { type dampedOscillator, prepareDampedOscillator } from "./dampedOscillator";
import { prepareProjectSecondaryCollider } from "./projectSecondaryCollider";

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
  if (props.end <= props.start)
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
    Math.ceil((props.end - props.start) / step),
  );
  const spacing: number = (props.end - props.start) / count;
  const times: readonly number[] = Array.from(
    { length: count + 1 },
    (_: unknown, knot: number): number =>
      knot === count ? props.end : props.start + knot * spacing,
  );
  const centreAt: (t: number) => IAutoMovieTransform = props.centre ?? world;
  const anchors: IAutoMovieTransform[] = [];
  const centres: IAutoMovieTransform[] = [];
  for (const time of times) {
    anchors.push(props.anchor(time));
    centres.push(centreAt(time));
  }
  const placeRoot: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
    preparePlace(props.root);
  const joints: readonly IJoint[] = props.joints.map(
    (joint: IAutoMovieSecondaryChain.IJoint): IJoint => {
      const place: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
        preparePlace(joint.tip);
      return {
        place,
        displacement: prepareDisplacement(
          respond(joint, place, anchors, centres, times),
          times,
          spacing,
        ),
        project: prepareProjectSecondaryCollider(joint.radius),
      };
    },
  );

  function sample(t: number): IAutoMovieSecondaryChain.IPose {
    const anchor: IAutoMovieTransform = props.anchor(t);
    const centre: IAutoMovieQuaternion = centreAt(t).rotation;
    const colliders: readonly IAutoMovieSecondaryChain.ICollider[] =
      props.colliders?.(t) ?? [];
    const segments: IAutoMovieSecondaryChain.ISegment[] = [];
    let base: IAutoMovieVector3 = placeRoot(anchor);
    let carriedBase: IAutoMovieVector3 = base;
    for (const { place, displacement, project } of joints) {
      const carried: IAutoMovieVector3 = place(anchor);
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
            displacement(t),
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
        tip = project(collider, base, length, tip);
      segments.push({
        base,
        tip,
        swing: shortestArcBetween(
          rest,
          AutoMovieEngineVector3.subtract(tip, base),
        ),
      });
      base = tip;
      carriedBase = carried;
    }
    return { segments };
  }

  return { success: true, value: { sample } };
}

/*
 * One segment's readers.
 */
interface IJoint {
  /*
   * Its tip's carriage on an anchor, world.
   */
  place: (frame: IAutoMovieTransform) => IAutoMovieVector3;

  /*
   * Its displacement from its carriage, centre space, at a second.
   */
  displacement: (t: number) => IAutoMovieVector3;

  /*
   * Its tip moved out of one collider.
   */
  project: (
    collider: IAutoMovieSecondaryChain.ICollider,
    base: IAutoMovieVector3,
    length: number,
    tip: IAutoMovieVector3,
  ) => IAutoMovieVector3;
}

/*
 * One segment's prepared oscillator.
 */
interface IResponse {
  /*
   * The displacement at the first knot, at rest.
   */
  start: IAutoMovieVector3;

  /*
   * The state after a time in each interval.
   */
  intervals: readonly ((tau: number) => dampedOscillator.IState)[];

  /*
   * The state after a time past the last knot, under gravity alone in the last
   * knot's centre space.
   */
  settling: (tau: number) => dampedOscillator.IState;
}

/*
 * A reader of a segment's displacement from its carriage, centre space, at a
 * second.
 */
function prepareDisplacement(
  { start, intervals, settling }: IResponse,
  times: readonly number[],
  spacing: number,
): (t: number) => IAutoMovieVector3 {
  const first: number = times[0]!;
  const last: number = times[times.length - 1]!;
  const final: number = intervals.length - 1;
  return (t: number): IAutoMovieVector3 => {
    if (t <= first) return start;
    if (t >= last) return settling(t - last).value;
    const knot: number = Math.min(final, Math.floor((t - first) / spacing));
    return intervals[knot]!(t - times[knot]!).value;
  };
}

/*
 * A segment's knot drives and the states they carry it through.
 */
function respond(
  joint: IAutoMovieSecondaryChain.IJoint,
  place: (frame: IAutoMovieTransform) => IAutoMovieVector3,
  anchors: readonly IAutoMovieTransform[],
  centres: readonly IAutoMovieTransform[],
  times: readonly number[],
): IResponse {
  const count: number = times.length - 1;
  const acceleration: (
    points: readonly IAutoMovieVector3[],
    knot: number,
  ) => IAutoMovieVector3 = prepareAcceleration(count, times);
  const carriage: IAutoMovieVector3[] = anchors.map(
    (anchor: IAutoMovieTransform, knot: number): IAutoMovieVector3 => {
      const centre: IAutoMovieTransform = centres[knot]!;
      return AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(centre.rotation),
        AutoMovieEngineVector3.subtract(
          place(anchor),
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
        acceleration(carriage, knot),
      ),
  );
  const omega: number = 2 * Math.PI * joint.frequency;
  const prepareResponse: (
    state: dampedOscillator.IState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => (tau: number) => dampedOscillator.IState = prepareDampedOscillator(
    omega,
    joint.damping,
  );
  const intervals: ((tau: number) => dampedOscillator.IState)[] = [];
  // The chain starts at rest under its gravity alone, as if its anchor had been
  // still before, and settles under it after the last knot, as if the anchor
  // stopped there: a drive read past the interval is not the anchor's.
  const start: dampedOscillator.IState = {
    value: AutoMovieEngineVector3.scale(pulls[0]!, 1 / (omega * omega)),
    rate: ZERO,
  };
  let state: dampedOscillator.IState = start;
  for (let knot: number = 0; knot < count; ++knot) {
    const tau: number = times[knot + 1]! - times[knot]!;
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(drives[knot + 1]!, drives[knot]!),
      1 / tau,
    );
    const interval: (tau: number) => dampedOscillator.IState = prepareResponse(
      state,
      drives[knot]!,
      slope,
    );
    intervals.push(interval);
    state = interval(tau);
  }
  return {
    start: start.value,
    intervals,
    settling: prepareResponse(state, pulls[count]!, ZERO),
  };
}

/*
 * The second difference of knot positions at one knot: central inside, the
 * four-point one-sided form `(2 p0 - 5 p1 + 4 p2 - p3) / h²` at either end.
 * The knots are evenly spaced but for the last interval's rounding, which the
 * first interval's spacing stands for.
 */
function prepareAcceleration(
  count: number,
  times: readonly number[],
): (points: readonly IAutoMovieVector3[], knot: number) => IAutoMovieVector3 {
  const spacing: number = times[1]! - times[0]!;
  const inverse: number = 1 / (spacing * spacing);
  return (
    points: readonly IAutoMovieVector3[],
    knot: number,
  ): IAutoMovieVector3 => {
    const combine = (
      weights: readonly number[],
      first: number,
      direction: 1 | -1,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(
        weights.reduce(
          (
            sum: IAutoMovieVector3,
            weight: number,
            offset: number,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.addScaled(
              sum,
              points[first + direction * offset]!,
              weight,
            ),
          ZERO,
        ),
        inverse,
      );
    if (knot === 0) return combine(ONE_SIDED, 0, 1);
    if (knot === count) return combine(ONE_SIDED, count, -1);
    return combine(CENTRAL, knot - 1, 1);
  };
}

/*
 * A reader of a point of a frame's space in the world, by the frame.
 */
function preparePlace(
  point: IAutoMovieVector3,
): (frame: IAutoMovieTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieTransform): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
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
