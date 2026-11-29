import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { spatialFrame } from "./internal/spatial/spatialFrame";

/**
 * Stride planning for any legged entity: when each foot is planted, where, and
 * how it swings between plants.
 */
export namespace AutoMovieEngineMotionStride {
  /**
   * Plan one limb's stances and swings over a window, as a pure function of
   * time.
   *
   * Stance `k` runs from the cycle's turns `k + touchdown` to
   * `k + touchdown + duty`, read back to film seconds through the cycle's
   * `when`: the touchdown share and duty factor of Hildebrand's
   * gait diagram (Hildebrand, "Symmetrical gaits of horses", Science 150,
   * 1965). Its plant is Raibert's neutral point (Raibert, Legged Robots That
   * Balance, 1986, ch. 2): where the mount is at the stance's middle second,
   * so the mount passes over the foot halfway through the stance and the leg
   * sweeps symmetrically. On a straight at speed `v` that is `v T_s / 2` ahead
   * of the mount's touchdown position for a stance of `T_s` seconds; on a
   * curve or under acceleration it stays exact where the linear formula is
   * not. Raibert's speed-error term `k (v − v_d)` is a feedback correction of
   * a hopping controller and is zero for a kinematic plan, so it is omitted.
   * The plant lies on the ground's height under it and faces the carrier's
   * heading at the same second.
   *
   * Between plants the foot moves horizontally on the minimum-jerk quintic
   * (Flash and Hogan 1985), so it lifts off and lands with zero horizontal
   * speed. Its height runs between the plants' heights on the same quintic,
   * plus `lift × sin(π u)` over the swing's progress `u` (as procedural
   * locomotion lifts a swing foot; Johansen, "Automated semi-procedural
   * animation for character locomotion", 2009), so the apex is at mid-swing
   * and the foot meets the ground descending. Its heading turns the shorter
   * way on the quintic.
   *
   * Stances are found once from the cycle's inverse; a read only searches
   * them, so the same second gives the same foot in any read order. A cycle
   * that stops (its `when` infinite) leaves its last stance planted for good,
   * plants it at the middle of that stance's part inside the window, and
   * starts no later stance; before the first touchdown the foot stands on its
   * first plant.
   *
   * @param props The carrier, mount, cycle, footfall row, lift, ground and
   *   window.
   * @returns The plan, or a refusal when the duty factor is outside `(0, 1)`,
   *   the touchdown share is outside `[0, 1)`, the lift is negative or the
   *   window ends before it starts.
   */
  export function plan(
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
    if (props.to < props.from)
      return {
        success: false,
        reason: `the window ends at ${props.to} s before it starts at ${props.from} s`,
      };
    const ground: IAutoMovieMotionGround = props.ground ?? LEVEL;

    // The first stance is the one in progress or last left at `from`; the last
    // is the one in progress at `to`, or the next one when `to` is in a swing.
    const first: number = Math.floor(
      props.cycle.turns(props.from) - touchdown,
    );
    const end: number = props.cycle.turns(props.to) - touchdown;
    const last: number =
      end - Math.floor(end) > duty ? Math.floor(end) + 1 : Math.floor(end);
    const stances: IAutoMovieMotionStride.IStance[] = [];
    for (let index: number = first; index <= last; ++index) {
      const start: number = props.cycle.when(index + touchdown);
      // A stopped cycle never reaches this touchdown, so no later stance
      // exists. The first stance's touchdown is at or before the turns at
      // `from`, so it is always reached.
      if (start === Infinity) break;
      stances.push(stance(props, ground, index, start));
    }

    return {
      success: true,
      value: {
        stances,
        sample: (seconds: number): IAutoMovieMotionStride.IFoot =>
          sample(props, stances, Math.min(Math.max(seconds, props.from), props.to)),
      },
    };
  }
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
 * Stance `index` touching down at `start`: its lift-off from the cycle's
 * inverse and its plant at the window's middle second, or, for a stance the
 * cycle never ends, at the middle of its part inside the planned window.
 */
function stance(
  props: IAutoMovieMotionStride.IProps,
  ground: IAutoMovieMotionGround,
  index: number,
  start: number,
): IAutoMovieMotionStride.IStance {
  const end: number = props.cycle.when(
    index + props.footfall.touchdown + props.footfall.duty,
  );
  const middle: number =
    end === Infinity
      ? (start + Math.max(start, props.to)) / 2
      : (start + end) / 2;
  const carrier: IAutoMovieTransform = props.carrier(middle);
  const mount: IAutoMovieVector3 = spatialFrame.point(carrier, props.mount);
  return {
    index,
    start,
    end,
    position: { x: mount.x, y: ground.height(mount.x, mount.z), z: mount.z },
    heading: spatialFrame.heading(carrier.rotation) / DEGREE,
  };
}

/*
 * The foot at a second inside the window: planted in the last stance that has
 * started, or swinging from it to the next.
 */
function sample(
  props: IAutoMovieMotionStride.IProps,
  stances: readonly IAutoMovieMotionStride.IStance[],
  seconds: number,
): IAutoMovieMotionStride.IFoot {
  // The last stance whose touchdown is not after the second; the first stance
  // starts at or before `from`, so one always exists.
  let low: number = 0;
  let high: number = stances.length - 1;
  while (low < high) {
    const middle: number = (low + high + 1) >> 1;
    if (stances[middle]!.start <= seconds) low = middle;
    else high = middle - 1;
  }
  const from: IAutoMovieMotionStride.IStance = stances[low]!;
  if (seconds <= from.end || low === stances.length - 1)
    return {
      position: { ...from.position },
      heading: from.heading,
      planted: true,
      stance: low,
      swing: 0,
    };
  const to: IAutoMovieMotionStride.IStance = stances[low + 1]!;
  const u: number = (seconds - from.end) / (to.start - from.end);
  const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(u);
  const turn: number =
    ((((to.heading - from.heading) % 360) + 540) % 360) - 180;
  return {
    position: {
      x: from.position.x + (to.position.x - from.position.x) * s,
      y:
        from.position.y +
        (to.position.y - from.position.y) * s +
        props.lift * Math.sin(Math.PI * u),
      z: from.position.z + (to.position.z - from.position.z) * s,
    },
    heading: from.heading + turn * s,
    planted: false,
    stance: low,
    swing: u,
  };
}
