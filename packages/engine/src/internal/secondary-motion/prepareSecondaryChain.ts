import type {
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { prepareProjectSecondaryCollider } from "./prepareProjectSecondaryCollider";
import type { ProjectSecondaryCollider } from "./prepare-project-secondary-collider/ProjectSecondaryCollider";
import type { IState as IDampedOscillatorState } from "./damped-oscillator/IState";
import { prepareDampedOscillator } from "./damped-oscillator/prepareDampedOscillator";

/**
 * Prepare a dangling chain's response to its anchor once, then read its pose
 * at any second.
 *
 * Each segment's tip is a mass on an isotropic spring to its rigid carriage on
 * the anchor, expressed in the centre space: its displacement `e` from that
 * carriage obeys `e'' + 2ζω e' + ω² e = g - a`, where `a` is the carriage's
 * acceleration in the centre space and `g` the segment's extra gravity there,
 * the frame's own motion ignored as Godot's spring-bone centre space does
 * (`_process_joints`, Godot 7c97c297793ce4711679491d34693a5719a79ebe,
 * scene/3d/spring_bone_simulator_3d.cpp, MIT). Every segment is driven by its
 * own carriage on the anchor, so each is one linear oscillator with an exact
 * solution. Wind adds `2ζω u`, where `u` is air velocity at the carried tip
 * expressed in the centre's axes. This is the increment over still air in
 * the linear viscous drag law `−c(v − u)`. The existing damping supplies
 * `c` per unit mass.
 * See https://mujoco.readthedocs.io/en/3.6.0/computation/fluid.html#inertia-based-model.
 *
 * The carriage is read at evenly spaced knots, at least four, and its
 * acceleration taken from them by second differences, central inside and
 * four-point one-sided at the two ends; both are exact for a cubic path. The
 * combined drive is linear between knots. Each interval's response is exact
 * (`dampedOscillator`), and the knot states are propagated once here. A read
 * evaluates only the interval it falls in from its knot state, so the pose is a
 * function of the second alone, the same for any read rate or order. The chain
 * starts at rest at `start`, settled under its gravity alone as if its anchor
 * had been still before, so a standing start swings from its carriage; before
 * `start` it holds that state, and after `end` it settles under its gravity
 * alone, as if the anchor and wind had stopped there.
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
  const offsets: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < props.joints.length; ++index) {
    const joint: IAutoMovieSecondaryChain.IJoint = props.joints[index]!;
    if (joint.frequency <= 0)
      return refuse(`joint ${index} needs a positive natural frequency`);
    if (joint.damping < 0)
      return refuse(`joint ${index} needs a nonnegative damping ratio`);
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      joint.tip,
      previous,
    );
    if (AutoMovieEngineVector3.length(offset) === 0)
      return refuse(`joint ${index} needs a positive length`);
    offsets.push(offset);
    previous = joint.tip;
  }

  const count: number = Math.max(
    INTERVALS,
    Math.ceil((props.end - props.start) / step),
  );
  const spacing: number = (props.end - props.start) / count;
  const { anchor: anchorAt, centre: centreAt, colliders: collidersAt } = props;
  const worldRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.identity();
  const world: ICentre = { translation: ZERO, inverse: worldRotation };
  const knotCentreAt: (t: number) => ICentre =
    centreAt === undefined
      ? (): ICentre => world
      : (t: number): ICentre => {
          const { translation, rotation } = centreAt(t);
          return {
            translation,
            inverse: AutoMovieEngineQuaternion.inverse(rotation),
          };
        };
  const rotationAt: (t: number) => IAutoMovieQuaternion =
    centreAt === undefined
      ? (): IAutoMovieQuaternion => worldRotation
      : (t: number): IAutoMovieQuaternion => centreAt(t).rotation;
  const times: number[] = [];
  const knots: IKnot[] = [];
  for (let knot: number = 0; knot <= count; ++knot) {
    const time: number =
      knot === count ? props.end : props.start + knot * spacing;
    times.push(time);
    knots.push({ time, anchor: anchorAt(time), centre: knotCentreAt(time) });
  }
  const last: number = times[count]!;
  const first: number = times[0]!;
  const locate: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      times.length,
      (index: number): number => times[index]!,
      "next",
    );
  const spans: IKnotStep[] = times
    .slice(1)
    .map((time: number, index: number): IKnotStep => {
      const duration: number = time - times[index]!;
      return { duration, inverse: 1 / duration };
    });
  const acceleration: ReturnType<typeof prepareAcceleration> =
    prepareAcceleration(count, spans[0]!.duration);
  const placeRoot: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
    preparePlace(props.root);
  const joints: readonly IJoint[] = props.joints.map(
    (joint: IAutoMovieSecondaryChain.IJoint, index: number): IJoint => {
      return {
        rest: prepareOffset(offsets[index]!),
        displacement: prepareDisplacement(
          joint,
          preparePlace(joint.tip),
          knots,
          spans,
          acceleration,
          props.wind,
        ),
        radius: joint.radius,
      };
    },
  );

  function sample(t: number): IAutoMovieSecondaryChain.IPose {
    const anchor: IAutoMovieTransform = anchorAt(t);
    const centre: IAutoMovieQuaternion = rotationAt(t);
    const colliders: readonly ProjectSecondaryCollider[] =
      collidersAt?.(t).map(prepareProjectSecondaryCollider) ?? [];
    const index: number = t <= first ? -1 : t >= last ? count : locate(t);
    const local: number = index < 0 ? 0 : t - times[index]!;
    const segments: IAutoMovieSecondaryChain.ISegment[] = [];
    let base: IAutoMovieVector3 = placeRoot(anchor);
    let carried: IAutoMovieVector3 = base;
    for (const { rest, displacement, radius } of joints) {
      const offset: IAutoMovieVector3 = rest(anchor);
      carried = AutoMovieEngineVector3.add(carried, offset);
      const length: number = AutoMovieEngineVector3.length(offset);
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          carried,
          AutoMovieEngineQuaternion.rotateVector(
            centre,
            displacement(index, local),
          ),
        ),
        base,
      );
      // A free tip exactly on its base names no direction; the carriage's is kept.
      let tip: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        base,
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.length(toward) === 0 ? offset : toward,
        ),
        length,
      );
      for (const project of colliders) tip = project(radius, base, length, tip);
      segments.push({
        base,
        tip,
        swing: shortestArcBetween(
          offset,
          AutoMovieEngineVector3.subtract(tip, base),
        ),
      });
      base = tip;
    }
    return { segments };
  }

  return { success: true, value: { sample } };
}

/**
 * One segment's readers.
 */
interface IJoint {
  /** The segment's rest offset after the live scale and rotation. */
  rest: (frame: IAutoMovieTransform) => IAutoMovieVector3;

  /**
   * Its displacement from its carriage, centre space, at a second.
   */
  displacement: (index: number, t: number) => IAutoMovieVector3;

  /**
   * Its collision radius, metres.
   */
  radius: number;
}

/**
 * A knot interval's length and its inverse for preparing the drive slope.
 */
interface IKnotStep {
  duration: number;
  inverse: number;
}

/**
 * The anchor and centre space read at a knot.
 */
interface IKnot {
  time: number;
  anchor: IAutoMovieTransform;
  centre: ICentre;
}

/** The origin and inverse rotation of the centre space. */
interface ICentre {
  translation: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
}

/**
 * A segment's knot drives and the states they carry it through.
 */
function prepareDisplacement(
  joint: IAutoMovieSecondaryChain.IJoint,
  place: (frame: IAutoMovieTransform) => IAutoMovieVector3,
  knots: readonly IKnot[],
  spans: readonly IKnotStep[],
  prepareCarriageAcceleration: ReturnType<typeof prepareAcceleration>,
  windAt: IAutoMovieSecondaryChain.IProps["wind"],
): IJoint["displacement"] {
  const count: number = knots.length - 1;
  const omega: number = 2 * Math.PI * joint.frequency;
  const windScale: number =
    windAt === undefined || joint.damping === 0
      ? 0
      : 2 * (joint.damping * omega);
  let airflow: IAutoMovieVector3[] | undefined;
  const carriage: IAutoMovieVector3[] = knots.map(
    ({ time, anchor, centre }: IKnot): IAutoMovieVector3 => {
      const tip: IAutoMovieVector3 = place(anchor);
      if (windAt !== undefined && windScale !== 0) {
        const velocity: IAutoMovieVector3 = windAt(tip, time);
        (airflow ??= []).push(
          AutoMovieEngineQuaternion.rotateVector(centre.inverse, velocity),
        );
      }
      return AutoMovieEngineQuaternion.rotateVector(
        centre.inverse,
        AutoMovieEngineVector3.subtract(tip, centre.translation),
      );
    },
  );
  const acceleration: (knot: number) => IAutoMovieVector3 =
    prepareCarriageAcceleration(carriage);
  const pullAt: (knot: number) => IAutoMovieVector3 = prepareGravity(
    knots,
    joint.gravity,
  );
  const drives: IAutoMovieVector3[] = knots.map(
    (_: IKnot, knot: number): IAutoMovieVector3 => {
      const drive: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pullAt(knot),
        acceleration(knot),
      );
      const air: IAutoMovieVector3 | undefined = airflow?.[knot];
      return air === undefined || (air.x === 0 && air.y === 0 && air.z === 0)
        ? drive
        : AutoMovieEngineVector3.addScaled(drive, air, windScale);
    },
  );
  const prepareResponse: (
    state: IDampedOscillatorState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => (t: number) => IDampedOscillatorState = prepareDampedOscillator(
    omega,
    joint.damping,
  );
  const intervals: ((t: number) => IDampedOscillatorState)[] = [];
  // The chain starts at rest under its gravity alone, as if its anchor had been
  // still before, and settles under it after the last knot, as if the anchor
  // stopped there: a drive read past the interval is not the anchor's.
  const start: IDampedOscillatorState = {
    value: AutoMovieEngineVector3.scale(pullAt(0), 1 / (omega * omega)),
    rate: ZERO,
  };
  let state: IDampedOscillatorState = start;
  for (let knot: number = 0; knot < count; ++knot) {
    const { duration, inverse }: IKnotStep = spans[knot]!;
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(drives[knot + 1]!, drives[knot]!),
      inverse,
    );
    const interval: (t: number) => IDampedOscillatorState = prepareResponse(
      state,
      drives[knot]!,
      slope,
    );
    intervals.push(interval);
    state = interval(duration);
  }
  intervals.push(prepareResponse(state, pullAt(count), ZERO));
  return (index: number, t: number): IAutoMovieVector3 =>
    index < 0 ? start.value : intervals[index]!(t).value;
}

/** Express the joint's world gravity once in each knot's centre space. */
function prepareGravity(
  knots: readonly IKnot[],
  gravity: number,
): (knot: number) => IAutoMovieVector3 {
  if (gravity === 0) return (): IAutoMovieVector3 => ZERO;
  const down: IAutoMovieVector3 = { x: 0, y: -gravity, z: 0 };
  const pulls: IAutoMovieVector3[] = knots.map(
    ({ centre }: IKnot): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(centre.inverse, down),
  );
  return (knot: number): IAutoMovieVector3 => pulls[knot]!;
}

/**
 * The second difference of knot positions at one knot: central inside, the
 * four-point one-sided form `(2 p0 - 5 p1 + 4 p2 - p3) / h²` at either end.
 * The knots are evenly spaced but for the last interval's rounding, which the
 * first interval's spacing stands for.
 */
function prepareAcceleration(
  count: number,
  spacing: number,
): (
  points: readonly IAutoMovieVector3[],
) => (knot: number) => IAutoMovieVector3 {
  const inverse: number = 1 / (spacing * spacing);
  return (points: readonly IAutoMovieVector3[]) => {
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
    return (knot: number): IAutoMovieVector3 => {
      if (knot === 0) return combine(ONE_SIDED, 0, 1);
      if (knot === count) return combine(ONE_SIDED, count, -1);
      return combine(CENTRAL, knot - 1, 1);
    };
  };
}

/**
 * A reader of a point of a frame's space in the world, by the frame.
 */
function preparePlace(
  point: IAutoMovieVector3,
): (frame: IAutoMovieTransform) => IAutoMovieVector3 {
  const offset: (frame: IAutoMovieTransform) => IAutoMovieVector3 =
    prepareOffset(point);
  return (frame: IAutoMovieTransform): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(frame.translation, offset(frame));
}

/** Rotate and scale a fixed local offset by the live frame. */
function prepareOffset({
  x,
  y,
  z,
}: IAutoMovieVector3): (frame: IAutoMovieTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieTransform): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: x * frame.scale.x,
      y: y * frame.scale.y,
      z: z * frame.scale.z,
    });
}

/**
 * A refusal of a chain outside the oscillator's domain.
 */
function refuse(reason: string): IAutoMovieSecondaryChain.IFailure {
  return { success: false, reason };
}

/**
 * The fewest knot intervals: the four knots the one-sided second difference
 * reads.
 */
const INTERVALS: number = 3;

/**
 * Weights of the central second difference.
 */
const CENTRAL: readonly number[] = [1, -2, 1];

/**
 * Weights of the four-point one-sided second difference.
 */
const ONE_SIDED: readonly number[] = [2, -5, 4, -1];

/**
 * The zero vector, never mutated.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
