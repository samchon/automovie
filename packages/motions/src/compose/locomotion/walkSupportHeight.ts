import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";
import { walkReachGround } from "./walkReachGround";
import { walkReachPelvis } from "./walkReach";
import { walkRootDistalShare } from "./walkRoot";
import type { IWalkReachPelvis } from "./walkReach";
import { WALK_LEG_ROCKER } from "./walkLeg";
import type { IAutoMovieMotionHumanWalkFoot } from "@automovie/interface";

/*
 * Limit the walking pelvis's rise above the two adjacent double-support
 * heights.
 * Parameter plan: The original alternating footfalls, amounts and unlowered root.
 * Parameter body: The performer's segment masses and measured leg length.
 * Parameter lift: Swing ankle height expressed in hip heights.
 * Parameter pelvis: The three pelvic joint angles at an action second, in degrees.
 * Parameter claim: The existing two-link knee-floor bound for this body.
 * Returns: The original horizontal root with its walking height bounded by both
 * planted legs and a reader of each landing's residual claim.
 */
export function walkSupportHeight(
  plan: IAutoMovieMotionHumanWalkSteps.IPlan,
  body: IAutoMovieMotionHumanBody,
  lift: number,
  pelvis: (seconds: number) => readonly [number, number, number],
  claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
): ISupport {
  const times: number[] = plan.stances
    .map(
      (
        stance: IAutoMovieMotionHumanWalkSteps.IPlan["stances"][number],
      ): number => stance.from,
    )
    .filter((time: number): boolean => time > 0)
    .sort((a: number, b: number): number => a - b);
  times.unshift(0);
  times.push(plan.duration);

  // Perry and Burnfield report a 4–5 cm whole-body vertical excursion.
  const rise: number =
    (0.04 + 0.05) / 2 -
    walkRootDistalShare(body) * lift * body.measure.hipHeight;
  function support(seconds: number): number {
    const feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
    > = {
      left: plan.foot("left", seconds),
      right: plan.foot("right", seconds),
    };
    const raw: IAutoMovieVector3 = plan.root(seconds);
    const hips: readonly [number, number, number] = pelvis(seconds);
    const frame: IWalkReachPelvis = walkReachPelvis(
      body,
      raw,
      plan.yaw(seconds),
      hips,
      feet,
    );
    const amount: number = plan.amount(seconds);
    return walkReachGround(
      body,
      raw,
      frame,
      feet,
      {},
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      undefined,
      undefined,
      {},
      amount,
    ).root.y;
  }
  // Each double-support height is a constant of the schedule, settled once
  // as the walk is planned.
  const heights: readonly number[] = times.map(support);
  const rootAt: ISupport["root"] = (t: number): IAutoMovieVector3 => {
    const root: IAutoMovieVector3 = plan.root(t);
    const amount: number = plan.amount(t);
    if (amount === 0 || t < times[0]! || t >= plan.duration) return root;
    let low: number = 0;
    let high: number = times.length - 1;
    while (high - low > 1) {
      const middle: number = Math.floor((low + high) / 2);
      if (times[middle]! <= t) low = middle;
      else high = middle;
    }
    const begin: number = heights[low]!;
    const u: number = (t - times[low]!) / (times[high]! - times[low]!);
    if (u === 0)
      return { ...root, y: root.y - amount * Math.max(0, root.y - begin) };
    const end: number = heights[high]!;
    const through: number = u * u * (3 - 2 * u);
    const limit: number =
      begin + (end - begin) * through + rise * Math.sin(Math.PI * u) ** 2;
    return { ...root, y: root.y - amount * Math.max(0, root.y - limit) };
  };
  // Each footfall's residual lowering is read directly from the stance it
  // lands in at its heel strike, which a swing's departure velocity,
  // clearance and middle path cannot affect: one scalar per footfall,
  // settled once as the walk is planned.
  // Each stance's lowering, in the stances' order.
  const landings: (number | undefined)[] = [];
  for (const [place, stance] of plan.stances.entries()) {
    if (stance.from <= 0) continue;
    const feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
    > = {
      left: plan.foot("left", stance.from),
      right: plan.foot("right", stance.from),
    };
    const frame: IWalkReachPelvis = walkReachPelvis(
      body,
      rootAt(stance.from),
      plan.yaw(stance.from),
      pelvis(stance.from),
      feet,
    );
    landings[place] = claim(
      frame.hips[stance.side],
      feet[stance.side].placement.ankle,
    );
  }
  const landing: ISupport["landing"] = (
    side: AutoMovieHumanSide,
    seconds: number,
  ): number => {
    let lowering: number | undefined;
    plan.stances.forEach((stance, place: number): void => {
      if (stance.side === side && stance.from === seconds)
        lowering = landings[place];
    });
    if (lowering === undefined)
      throw new Error(
        `walkSupportHeight: no ${side} footfall lands at ${seconds} s.`,
      );
    return lowering;
  };
  return { root: rootAt, landing };
}

/*
 * Walking pelvis height and the approaching ankle's claim at touchdown.
 */
interface ISupport {
  /*
   * The scheduled horizontal path at its contact-constrained height.
   */
  root: IAutoMovieMotionHumanWalkSteps.IPlan["root"];

  /*
   * A footfall's residual lowering under that root at its heel strike, metres.
   */
  landing: (side: AutoMovieHumanSide, seconds: number) => number;
}
