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
   * @param reference Lift-off or leading touchdown in stride turns. Bob starts
   *   at the clock's origin.
   * @returns A reader by accumulated stride turns, in degrees nose-down.
   */
  export function prepareHeadPitch(
    timing: IAutoMovieGaitTable.INod["timing"],
    halfRange: number,
    reference: number,
  ): (turns: number) => number {
    const single: number = 2 * Math.PI;
    const double: number = 4 * Math.PI;
    if (timing === "support")
      return (turns: number): number =>
        -halfRange * Math.cos(double * (turns - reference));
    if (timing === "bob")
      return (turns: number): number => -halfRange * Math.cos(double * turns);
    return (turns: number): number =>
      halfRange * Math.cos(single * (turns - reference));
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

    // Include the stances that bound a swing at either end of the window.
    const first: number = Math.floor(props.cycle.turns(props.start) - touchdown);
    const ending: number = Math.floor(props.cycle.turns(props.end) - touchdown);
    let last: number = ending;
    const stances: IIndexed[] = [];
    for (let index: number = first; index <= last; ++index) {
      const start: number = props.cycle.when(index + touchdown);
      // A stopped cycle never reaches this touchdown or any later one.
      if (start === Infinity) break;
      const end: number = props.cycle.when(index + touchdown + duty);
      stances.push({ index, start, end });
      if (index === ending && end <= props.end) ++last;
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
  const ranged: (
    start: number,
    end: number,
    middle: number,
    carrier: IAutoMovieTransform,
    place: (mount: IAutoMovieVector3) => IAutoMovieVector3,
  ) => IAutoMovieVector3 =
    props.range === undefined
      ? (): IAutoMovieVector3 => props.mount
      : prepareRanged(props, props.range);
  const stance: (window: IIndexed) => IAutoMovieMotionStride.IStance =
    prepareStance(props, ground, ranged);
  const stances: IAutoMovieMotionStride.IStance[] = windows.map(
    stance,
  );
  const sample: (t: number) => IAutoMovieMotionStride.IFoot = prepareSample(
    props,
    stances,
  );
  const { start, end }: IFrame = props;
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
 * stance's times are given. Intersect the per-axis offset bounds at the nodes
 * and clamp zero to the result.
 */
function prepareRanged(
  props: IFrame,
  range: IAutoMovieMotionStride.IRange,
): (
  start: number,
  end: number,
  middle: number,
  carrier: IAutoMovieTransform,
  place: (mount: IAutoMovieVector3) => IAutoMovieVector3,
) => IAutoMovieVector3 {
  const across: (min: number, max: number) => number = prepareOffset(
    range.nominal.x,
    range.deviation.x,
  );
  const along: (min: number, max: number) => number = prepareOffset(
    range.nominal.z,
    range.deviation.z,
  );
  const { carrier, mount }: IFrame = props;
  return (
    start: number,
    end: number,
    middle: number,
    middleFrame: IAutoMovieTransform,
    place: (mount: IAutoMovieVector3) => IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const neutral: IAutoMovieVector3 = place(mount);
    neutral.y = 0;
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    function bound(t: number): void {
      const frame: IAutoMovieTransform = t === middle ? middleFrame : carrier(t);
      const foot: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame.rotation),
        AutoMovieEngineVector3.subtract(neutral, frame.translation),
      );
      minX = Math.min(minX, foot.x);
      maxX = Math.max(maxX, foot.x);
      minZ = Math.min(minZ, foot.z);
      maxZ = Math.max(maxZ, foot.z);
    }
    bound(end);
    for (let t: number = start; t < end; t += NODE) {
      bound(t);
      if (t + NODE === t) break;
    }
    return {
      x: mount.x + across(minX, maxX),
      y: mount.y,
      z: mount.z + along(minZ, maxZ),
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
): (min: number, max: number) => number {
  const least: number = nominal - deviation;
  const greatest: number = nominal + deviation;
  return (min: number, max: number): number => {
    const low: number = least - min;
    const high: number = greatest - max;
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
  mount: ReturnType<typeof prepareRanged>,
): (window: IIndexed) => IAutoMovieMotionStride.IStance {
  const plannedEnd: number = props.end;
  const readCarrier: IFrame["carrier"] = props.carrier;
  return (window: IIndexed): IAutoMovieMotionStride.IStance => {
    const { index, start, end }: IIndexed = window;
    const finish: number = end === Infinity ? Math.max(start, plannedEnd) : end;
    const middle: number = (start + finish) / 2;
    const carrier: IAutoMovieTransform = readCarrier(middle);
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      spatialFrame.preparePoint(carrier);
    const point: IAutoMovieVector3 =
      place(mount(start, finish, middle, carrier, place));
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
    // At a shared touchdown, use the latest authored stance.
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
