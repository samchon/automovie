import type {
  IAutoMovieGaitTable,
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Stride planning for any legged entity: when each foot is planted, where, and
 * how it swings between plants.
 */
export namespace AutoMovieEngineMotionStride {
  /**
   * Prepare the head's signed pitch. Support and bob timing give two beats per
   * stride, while lead timing gives one.
   *
   * @param timing The gait's head pitch timing.
   * @param halfRange Half the gait's pitch range, in degrees.
   * @param reference Lift-off phase for support or leading touchdown phase for
   *   lead. Bob starts at the clock's own origin.
   * @returns The reader of the turns of the caller's stride clock: the pitch in
   *   degrees, positive nose-down.
   */
  export function prepareHeadPitch(
    timing: IAutoMovieGaitTable.INod["timing"],
    halfRange: number,
    reference: number,
  ): (phase: number) => number {
    const single: number = 2 * Math.PI;
    const double: number = 4 * Math.PI;
    if (timing === "support")
      return (phase: number): number =>
        -halfRange * Math.cos(double * (phase - reference));
    if (timing === "bob")
      return (phase: number): number => -halfRange * Math.cos(double * phase);
    return (phase: number): number =>
      halfRange * Math.cos(single * (phase - reference));
  }

  /**
   * Prepare one limb's stances and swings over a window, as a pure function of
   * time.
   *
   * Stance `k` runs from the cycle's turns `k + touchdown` to `k + touchdown +
   * duty`, read back to film seconds through the cycle's `when`: the touchdown
   * share and duty factor of Hildebrand's gait diagram (Hildebrand,
   * "Symmetrical gaits of horses", Science 150, 1965). Its plant is Raibert's
   * neutral point (Raibert, Legged Robots That Balance, 1986, ch. 2): where the
   * mount is at the stance's middle second, so the mount passes over the foot
   * halfway through the stance and the leg sweeps symmetrically. On a straight
   * at speed `v` that is `v T_s / 2` ahead of the mount's touchdown position
   * for a stance of `T_s` seconds; on a curve or under acceleration it stays
   * exact where the linear formula is not. Raibert's speed-error term `k (v −
   * v_d)` is a feedback correction of a hopping controller and is zero for a
   * kinematic plan, so it is omitted. The plant lies on the ground's height
   * under it and faces the carrier's heading at the same second.
   *
   * With `range`, the plant moves along the carrier's frame by the least that
   * keeps the foot inside the leg's box through the stance: towr's
   * range-of-motion constraint (ethz-adrl/towr d6c6787,
   * `towr/src/range_of_motion_constraint.cc`) at the 0.08 s nodes
   * `towr/src/parameters.cc` sets. A stance that sweeps farther than the box
   * has no such plant and keeps the neutral point.
   *
   * Between plants the foot moves horizontally on the minimum-jerk quintic
   * (Flash and Hogan 1985), so it lifts off and lands with zero horizontal
   * speed. Its height runs between the plants' heights on the same quintic,
   * plus `lift × sin(π u)` over the swing's progress `u` (as procedural
   * locomotion lifts a swing foot; Johansen, "Automated semi-procedural
   * animation for character locomotion", 2009), so the apex is at mid-swing and
   * the foot meets the ground descending. Its heading turns the shorter way on
   * the quintic.
   *
   * Stances are found once from the cycle's inverse; a read only searches them,
   * so the same second gives the same foot in any read order. A cycle that
   * stops (its `when` infinite) leaves its last stance planted for good, plants
   * it at the middle of that stance's part inside the window, and starts no
   * later stance; before the first touchdown the foot stands on its first
   * plant.
   *
   * @param props The carrier, mount, cycle, footfall row, lift, ground and
   *   window.
   * @returns The plan, or a refusal when the duty factor is outside `(0, 1)`,
   *   the touchdown share is outside `[0, 1)`, the lift is negative or the
   *   window ends before it starts.
   */
  export function preparePlan(
    props: IAutoMovieMotionStride.IProps,
  ): IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure {
    const touchdown: number = props.footfall.touchdown;
    const duty: number = props.footfall.duty;
    if (duty <= 0 || duty >= 1)
      return {
        success: false,
        reason: `the duty factor ${duty} is not inside (0, 1)`,
      };
    if (touchdown < 0 || touchdown >= 1)
      return {
        success: false,
        reason: `the touchdown share ${touchdown} is not inside [0, 1)`,
      };
    if (props.lift < 0)
      return { success: false, reason: `the lift ${props.lift} m is negative` };
    if (props.end < props.start)
      return {
        success: false,
        reason: `the window ends at ${props.end} s before it starts at ${props.start} s`,
      };
    const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;

    // The first stance is the one in progress or last left at `from`; the last
    // is the one in progress at `to`, or the next one when `to` is in a swing.
    const first: number = Math.floor(props.cycle.turns(props.start) - touchdown);
    const turns: number = props.cycle.turns(props.end) - touchdown;
    const last: number =
      turns - Math.floor(turns) > duty
        ? Math.floor(turns) + 1
        : Math.floor(turns);
    const stances: IIndexed[] = [];
    for (let index: number = first; index <= last; ++index) {
      const start: number = props.cycle.when(index + touchdown);
      // A stopped cycle never reaches this touchdown, so no later stance
      // exists. The first stance's touchdown is at or before the turns at
      // `from`, so it is always reached.
      if (start === Infinity) break;
      const end: number = props.cycle.when(index + touchdown + duty);
      stances.push({ index, start, end });
    }
    return prepareFoot(props, ground, stances);
  }

  /**
   * Prepare one limb's swings between stances given as windows of film seconds, as
   * a pure function of time: for a limb whose touchdown and duty change from
   * stride to stride, as a legged law's stances do across a change of gait or
   * at a square halt.
   *
   * Each window's plant is Raibert's neutral point, the mount's position at the
   * window's middle second on the ground, facing the carrier's heading then; a
   * window that never ends takes the middle of its part inside the planned
   * window. A `range` moves the plant as in `preparePlan`. Between windows the
   * foot swings as in `preparePlan`: minimum-jerk in plan and height, plus `lift
   * × sin(π u)`. Before the first window the foot stands on its first plant, and
   * after the last it stays there.
   *
   * @param props The carrier, mount, stance windows, lift, ground and window.
   * @returns The plan, its stances indexed by their position among the given
   *   windows, or a refusal when no window is given, a window ends before it
   *   starts or starts before the one before it ends, the lift is negative or
   *   the planned window ends before it starts.
   */
  export function preparePlace(
    props: IAutoMovieMotionStride.IPlace,
  ): IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure {
    if (props.stances.length === 0)
      return { success: false, reason: "no stance window is given" };
    for (let k: number = 0; k < props.stances.length; ++k) {
      const window: IAutoMovieMotionStride.IWindow = props.stances[k]!;
      if (window.end < window.start)
        return {
          success: false,
          reason: `stance ${k} lifts at ${window.end} s before it lands at ${window.start} s`,
        };
      if (k > 0 && window.start < props.stances[k - 1]!.end)
        return {
          success: false,
          reason: `stance ${k} lands at ${window.start} s before stance ${k - 1} lifts at ${props.stances[k - 1]!.end} s`,
        };
    }
    if (props.lift < 0)
      return { success: false, reason: `the lift ${props.lift} m is negative` };
    if (props.end < props.start)
      return {
        success: false,
        reason: `the window ends at ${props.end} s before it starts at ${props.start} s`,
      };
    const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;
    return prepareFoot(
      props,
      ground,
      props.stances.map(
        (
          window: IAutoMovieMotionStride.IWindow,
          index: number,
        ): IIndexed => ({ index, start: window.start, end: window.end }),
      ),
    );
  }
}

/*
 * What a stance's plant and a swing's sample read: the carrier, the mount, the
 * lift and the planned window.
 */
type IFrame = Pick<
  IAutoMovieMotionStride.IPlace,
  "carrier" | "mount" | "lift" | "range" | "start" | "end"
>;

/*
 * A stance's window with its index.
 */
interface IIndexed extends IAutoMovieMotionStride.IWindow {
  index: number;
}

/*
 * The plan over its windows, each planted once: reads clamp to the planned
 * window.
 */
function prepareFoot(
  props: IFrame,
  ground: IAutoMovieMotionGround,
  windows: readonly IIndexed[],
): IAutoMovieMotionStride.ISuccess {
  const ranged: (window: IIndexed) => IAutoMovieVector3 =
    props.range === undefined
      ? (): IAutoMovieVector3 => props.mount
      : prepareRanged(props, props.range);
  const stance: (
    window: IIndexed,
    mount: IAutoMovieVector3,
  ) => IAutoMovieMotionStride.IStance = prepareStance(props, ground);
  const stances: IAutoMovieMotionStride.IStance[] = windows.map(
    (window: IIndexed): IAutoMovieMotionStride.IStance =>
      stance(window, ranged(window)),
  );
  const sample: (t: number) => IAutoMovieMotionStride.IFoot = prepareSample(
    props,
    stances,
  );
  const { start: start, end: end }: IFrame = props;
  return {
    success: true,
    value: {
      stances: stances.map(
        (
          stance: IAutoMovieMotionStride.IStance,
        ): IAutoMovieMotionStride.IStance => ({
          ...stance,
          position: { ...stance.position },
          ...(stance.normal == null ? {} : { normal: { ...stance.normal } }),
        }),
      ),
      sample: (t: number): IAutoMovieMotionStride.IFoot =>
        sample(Math.min(Math.max(t, start), end)),
    },
  };
}

/*
 * Seconds between the nodes the range holds the foot at: towr's
 * `dt_constraint_range_of_motion_` (towr d6c6787, towr/src/parameters.cc).
 */
const NODE: number = 0.08;

/*
 * The carrier's point a window is planted under, moved into the leg's range of
 * motion: at each node of the stance the foot in the carrier's frame lies
 * within the deviation of the nominal (towr d6c6787,
 * towr/src/range_of_motion_constraint.cc, BSD-3-Clause,
 * `UpdateConstraintAtInstance` and `UpdateBoundsAtInstance`). towr solves these
 * bounds with the body's motion in one nonlinear program. Here the body and the
 * stance's times are given, so moving the mount moves the foot at every node by
 * the same offset, each node bounds each axis of the offset alone, and the
 * least offset is zero clamped to the bounds' intersection.
 */
function prepareRanged(
  props: IFrame,
  range: IAutoMovieMotionStride.IRange,
): (window: IIndexed) => IAutoMovieVector3 {
  const stance: (
    window: IIndexed,
    mount: IAutoMovieVector3,
  ) => IAutoMovieMotionStride.IStance = prepareStance(props, LEVEL);
  const across: (places: readonly number[]) => number = prepareOffset(
    range.nominal.x,
    range.deviation.x,
  );
  const along: (places: readonly number[]) => number = prepareOffset(
    range.nominal.z,
    range.deviation.z,
  );
  return (window: IIndexed): IAutoMovieVector3 => {
    const own: IAutoMovieMotionStride.IStance = stance(window, props.mount);
    const finish: number =
      own.end === Infinity ? Math.max(own.start, props.end) : own.end;
    const nodes: number[] = [finish];
    for (let t: number = own.start; t < finish; t += NODE) nodes.push(t);
    const feet: IAutoMovieVector3[] = nodes.map(
      (t: number): IAutoMovieVector3 => {
        const carrier: IAutoMovieTransform = props.carrier(t);
        return AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(carrier.rotation),
          AutoMovieEngineVector3.subtract(own.position, carrier.translation),
        );
      },
    );
    return {
      x:
        props.mount.x +
        across(feet.map((foot: IAutoMovieVector3): number => foot.x)),
      y: props.mount.y,
      z:
        props.mount.z +
        along(feet.map((foot: IAutoMovieVector3): number => foot.z)),
    };
  };
}

/*
 * The least offset along an axis that brings every foot's place on it into the
 * range, or none where the stance sweeps farther than the range.
 */
function prepareOffset(
  nominal: number,
  deviation: number,
): (places: readonly number[]) => number {
  const least: number = nominal - deviation;
  const greatest: number = nominal + deviation;
  return (places: readonly number[]): number => {
    let low: number = -Infinity;
    let high: number = Infinity;
    for (const place of places) {
      low = Math.max(low, least - place);
      high = Math.min(high, greatest - place);
    }
    return low > high ? 0 : Math.min(Math.max(0, low), high);
  };
}
/*
 * A level ground at y = 0.
 */
const LEVEL: IAutoMovieMotionGround = { height: (): number => 0 };

/*
 * Radians per degree.
 */
const DEGREE: number = Math.PI / 180;

/*
 * A window's stance: its plant under the carrier's point `mount` at the
 * window's middle second, or, for a stance that never ends, at the middle of
 * its part inside the planned window.
 */
function prepareStance(
  props: IFrame,
  ground: IAutoMovieMotionGround,
): (
  window: IIndexed,
  mount: IAutoMovieVector3,
) => IAutoMovieMotionStride.IStance {
  return (
    window: IIndexed,
    mount: IAutoMovieVector3,
  ): IAutoMovieMotionStride.IStance => {
    const { index, start, end }: IIndexed = window;
    const middle: number =
      end === Infinity
        ? (start + Math.max(start, props.end)) / 2
        : (start + end) / 2;
    const carrier: IAutoMovieTransform = props.carrier(middle);
    const point: IAutoMovieVector3 =
      spatialFrame.preparePoint(carrier)(mount);
    const support: IAutoMovieWorldGroundSample | undefined = ground.sample?.(
      point.x,
      point.z,
    );
    return {
      index,
      start,
      end,
      position: {
        x: point.x,
        y: support?.height ?? ground.height(point.x, point.z),
        z: point.z,
      },
      ...(support === undefined
        ? {}
        : { normal: support.normal === null ? null : { ...support.normal } }),
      heading: spatialFrame.heading(carrier.rotation) / DEGREE,
    };
  };
}

/*
 * The foot at a second inside the window: planted in the last stance that has
 * started, or swinging from it to the next.
 */
function prepareSample(
  props: IFrame,
  stances: readonly IAutoMovieMotionStride.IStance[],
): (t: number) => IAutoMovieMotionStride.IFoot {
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const { lift }: IFrame = props;
  const feet = stances.map((stance, index) => {
    const next = stances[index + 1];
    return {
      stance,
      swing: next === undefined ? null : {
        span: next.start - stance.end,
        x: next.position.x - stance.position.x,
        y: next.position.y - stance.position.y,
        z: next.position.z - stance.position.z,
        turn: ((((next.heading - stance.heading) % 360) + 540) % 360) - 180,
      },
    };
  });
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stances.length,
      (index: number): number => stances[index]!.start,
    );
  return (t: number): IAutoMovieMotionStride.IFoot => {
    // The last stance whose touchdown is not after the second; the first stance
    // starts at or before `from`, so one always exists.
    const k: number = Math.max(0, firstAfter(t) - 1);
    const { stance: from, swing } = feet[k]!;
    if (t < from.end || swing === null)
      return {
        position: { ...from.position },
        heading: from.heading,
        planted: true,
        stance: k,
        swing: 0,
      };
    const u: number = (t - from.end) / swing.span;
    const s: number = jerk.share(u);
    return {
      position: {
        x: from.position.x + swing.x * s,
        y:
          from.position.y +
          swing.y * s +
          lift * Math.sin(Math.PI * u),
        z: from.position.z + swing.z * s,
      },
      heading: from.heading + swing.turn * s,
      planted: false,
      stance: k,
      swing: u,
    };
  };
}
