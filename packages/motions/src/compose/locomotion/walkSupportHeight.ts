import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { prepareWalkReachGround } from "./walkReachGround";
import { prepareWalkReachPelvis } from "./walkReach";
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
export function prepareWalkSupportHeight(
  plan: IAutoMovieMotionHumanWalkSteps.IPlan,
  body: IAutoMovieMotionHumanBody,
  lift: number,
  pelvis: (t: number) => readonly [number, number, number],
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
  const pelvisAt: ReturnType<typeof prepareWalkReachPelvis> =
    prepareWalkReachPelvis(body);
  const ground: ReturnType<typeof prepareWalkReachGround> =
    prepareWalkReachGround(body);
  function feetAt(
    t: number,
  ): Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  > {
    return { left: plan.foot("left", t), right: plan.foot("right", t) };
  }
  function support(t: number): number {
    const feet: ReturnType<typeof feetAt> = feetAt(t);
    const raw: IAutoMovieVector3 = plan.root(t);
    const hips: readonly [number, number, number] = pelvis(t);
    const frame: IWalkReachPelvis = pelvisAt(raw, plan.yaw(t), hips, feet);
    const amount: number = plan.amount(t);
    return ground(
      raw,
      frame,
      feet,
      {},
      WALK_LEG_ROCKER * amount,
      undefined,
      {},
      undefined,
      {},
      amount,
    ).root.y;
  }
  // Each double-support height is a constant of the schedule, settled once
  // as the walk is planned.
  const knots: readonly IKnot[] = times.map(
    (time: number): IKnot => ({ time, height: support(time) }),
  );
  const duration: number = plan.duration;
  const segment: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!.time,
      "next",
    );
  const rootAt: ISupport["root"] = (t: number): IAutoMovieVector3 => {
    const root: IAutoMovieVector3 = plan.root(t);
    const amount: number = plan.amount(t);
    if (amount === 0 || t < knots[0]!.time || t >= duration) return root;
    const place: number = segment(t);
    const start: IKnot = knots[place]!;
    const end: IKnot = knots[place + 1]!;
    const u: number = (t - start.time) / (end.time - start.time);
    if (u === 0)
      return {
        ...root,
        y: root.y - amount * Math.max(0, root.y - start.height),
      };
    const through: number = u * u * (3 - 2 * u);
    const limit: number =
      start.height +
      (end.height - start.height) * through +
      rise * Math.sin(Math.PI * u) ** 2;
    return { ...root, y: root.y - amount * Math.max(0, root.y - limit) };
  };
  // Each footfall's residual lowering is read directly from the stance it
  // lands in at its heel strike, which a swing's departure velocity,
  // clearance and middle path cannot affect: one scalar per footfall,
  // settled once as the walk is planned.
  // Each footfall's lowering, in the stances' order.
  const landings: readonly ILanding[] = plan.stances.flatMap(
    (
      stance: IAutoMovieMotionHumanWalkSteps.IPlan["stances"][number],
    ): ILanding[] => {
      if (stance.from <= 0) return [];
      const feet: ReturnType<typeof feetAt> = feetAt(stance.from);
      const frame: IWalkReachPelvis = pelvisAt(
        rootAt(stance.from),
        plan.yaw(stance.from),
        pelvis(stance.from),
        feet,
      );
      return [
        {
          side: stance.side,
          time: stance.from,
          lowering: claim(
            frame.hips[stance.side],
            feet[stance.side].placement.ankle,
          ),
        },
      ];
    },
  );
  return {
    root: rootAt,
    prepareLanding: (side: AutoMovieHumanSide): ((t: number) => number) => {
      // A second two of its footfalls land at is the later one's.
      const own: readonly ILanding[] = landings
        .filter((landing: ILanding): boolean => landing.side === side)
        .reverse();
      return (t: number): number => {
        const landing: ILanding | undefined = own.find(
          (landing: ILanding): boolean => landing.time === t,
        );
        if (landing === undefined)
          throw new Error(
            `walkSupportHeight: no ${side} footfall lands at ${t} s.`,
          );
        return landing.lowering;
      };
    },
  };
}

/*
 * A double support's second and the pelvis's height there.
 */
interface IKnot {
  time: number;
  height: number;
}

/*
 * A footfall's foot, the second it lands at and its residual lowering.
 */
interface ILanding {
  side: AutoMovieHumanSide;
  time: number;
  lowering: number;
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
   * A foot's footfalls' residual lowering under that root, metres: the reader at
   * the second of one's heel strike.
   */
  prepareLanding: (side: AutoMovieHumanSide) => (t: number) => number;
}
