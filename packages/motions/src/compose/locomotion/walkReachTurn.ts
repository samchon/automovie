import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
} from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IWalkReachPelvis } from "./IWalkReachPelvis";
import { WALK_REACH_TWIST } from "./WALK_REACH_TWIST";
import { walkReachPivot as pivot } from "./walkReachPivot";
import { walkReachWeight } from "./walkReachWeight";

/*
 * Read the pelvis heading and stance pivots before any root or hip placement.
 * Parameter planned: The unconstrained heading, degrees.
 * Parameter feet: Each actual scheduled foot and its swing share.
 * Returns: The same heading and toe-pad pivots used by pelvis, in degrees.
 */
export function walkReachTurn(
  planned: number,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
): Pick<IWalkReachPelvis, "yaw" | "pivots"> {
  const left: IBand | undefined = band(planned, feet.left);
  const right: IBand | undefined = band(planned, feet.right);
  return {
    yaw: between(planned, left, right),
    pivots: { left: left?.pivot ?? 0, right: right?.pivot ?? 0 },
  };
}

/*
 * A claiming foot's band: its pivoted heading, near the planned one, give or
 * take `TWIST` over its claim.
 */
interface IBand {
  /*
   * Its toe-pad pivot, degrees.
   */
  pivot: number;

  /*
   * Its pivoted heading, degrees.
   */
  heading: number;

  /*
   * That heading near the planned one, degrees.
   */
  centre: number;

  /*
   * Its claim on the pelvis.
   */
  weight: number;

  /*
   * The turn it allows either way, degrees.
   */
  half: number;
}

/*
 * A foot's band; none where it claims nothing.
 */
function band(
  planned: number,
  foot: IAutoMovieMotionHumanWalkFoot.IScheduled,
): IBand | undefined {
  const weight: number = walkReachWeight(foot);
  if (weight <= 0) return undefined;
  const direction: IHumanFootHeadingPitch = humanFootHeadingPitch(
    foot.placement.rotation,
  );
  const turn: number = pivot(planned, direction);
  return {
    pivot: turn,
    heading: direction.heading + turn,
    centre:
      planned +
      AutoMovieEngineMath.wrapDegrees(direction.heading + turn - planned),
    weight,
    half: WALK_REACH_TWIST / weight,
  };
}

/*
 * The heading a band holds another inside itself, degrees.
 */
function within(yaw: number, own: IBand | undefined): number {
  if (own === undefined) return yaw;
  const turned: number = AutoMovieEngineMath.wrapDegrees(yaw - own.heading);
  return Math.abs(turned) > own.half
    ? yaw - (turned - (Math.sign(turned) * WALK_REACH_TWIST) / own.weight)
    : yaw;
}

/*
 * The heading between the two feet's bands, degrees. Disjoint bands hold the
 * pelvis at the nearest heading in their gap.
 */
function between(
  planned: number,
  left: IBand | undefined,
  right: IBand | undefined,
): number {
  if (left !== undefined && right !== undefined) {
    const swapped: boolean = right.centre < left.centre;
    const a: IBand = swapped ? right : left;
    const b: IBand = swapped ? left : right;
    const upper: number = a.centre + a.half;
    const lower: number = b.centre - b.half;
    if (upper < lower) return Math.min(lower, Math.max(upper, planned));
  }
  return within(within(planned, left), right);
}
