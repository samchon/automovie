import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { HUMAN_ARM_TRAJECTORY_STEP } from "./HUMAN_ARM_TRAJECTORY_STEP";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import type { ITrajectoryArmGoalContext } from "./ITrajectoryArmGoalContext";
import type { TrajectoryArmGoalLimb } from "./TrajectoryArmGoalLimb";
import { trajectoryArmGoalRest } from "./trajectoryArmGoalRest";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import { trajectoryLimbSwivelsSwivels } from "./trajectoryLimbSwivelsSwivels";

/*
 * The arms a display shows as trajectories that start after their action take them
 * over, at one start: each trajectory's rest there. Before its trajectory an arm is the
 * plan's own. Where the plan writes it no goal at the display's last knot
 * before the start (the frame grid from the action's start and the plan's
 * events, `trajectoryLimbSwivels`), the display shows its joints, read at the start
 * without the goal. Where it writes one, the display places the goal at the
 * swivel and branch of its trajectory of the plan's goals, continued from the arms
 * the action is entered with (`readHumanSegmentLeaf.swivels`), and holds that
 * knot's swivel and branch until the trajectory takes over
 * (`trajectoryLimbSwivelKnots.between`). That trajectory is laid here on the same knots
 * and the goal at the start placed at its last knot, so the rest is the arm
 * shown, not a cold fit of the goal, which may turn the upper arm and the
 * forearm another way for the same hand place.
 * Parameter context: The action's context: the body and the arms it is entered
 * with.
 * Parameter plan: The law's plan, whose events the display knots at.
 * Parameter shown: The posture the display shows before the trajectories.
 * Parameter arms: The arms whose trajectories start at `start`.
 * Parameter start: The trajectories' start, seconds since the plan's start, positive.
 * Returns: Each arm's rest.
 */
export function trajectoryArmGoalShownRests(
  context: ITrajectoryArmGoalContext,
  plan: IAutoMovieMotionHumanActionPlan,
  shown: (seconds: number) => IAutoMovieMotionHumanPosture,
  arms: readonly ITrajectoryArmGoalArm[],
  start: number,
): Map<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const out: Map<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles> =
    new Map();
  function limb(arm: ITrajectoryArmGoalArm): TrajectoryArmGoalLimb {
    return `${arm.side}Arm`;
  }
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  const instants: number[] = plan.events
    .map((event: IAutoMovieMotionEvent): number => event.share * plan.duration)
    .filter((t: number): boolean => t > 0 && t < start - 1e-9);
  let last: number = step * Math.floor((start - 1e-9) / step);
  for (const t of instants) if (t > last) last = t;
  const written: ITrajectoryArmGoalArm[] = arms.filter(
    (arm: ITrajectoryArmGoalArm): boolean =>
      shown(last).limbs[limb(arm)] !== undefined,
  );
  const at: IAutoMovieMotionHumanPosture = shown(start);

  // An arm with no goal before its trajectory: the plan's own joints.
  if (written.length < arms.length) {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...at.limbs };
    for (const arm of arms) delete limbs[limb(arm)];
    const pose: IAutoMoviePose = resolveHumanPosture(body, { ...at, limbs }).pose;
    for (const arm of arms)
      if (!written.includes(arm))
        out.set(limb(arm), humanArmAnglesAngles(pose, arm.side));
  }
  if (written.length === 0) return out;

  // An arm on a goal before its trajectory: the display's trajectory of the goals,
  // its first knot placed at the arms as entered (`rest`, on the plan's own
  // posture at its start), read at its last knot before the start.
  const first: IAutoMovieMotionHumanPosture = shown(0);
  const bare: IAutoMovieMotionHumanPosture["limbs"] = { ...first.limbs };
  for (const arm of written) delete bare[limb(arm)];
  let entered: IAutoMoviePose = resolveHumanPosture(body, {
    ...first,
    limbs: bare,
  }).pose;
  for (const arm of written)
    entered = HumanArmClearance.posed(
      entered,
      arm.side,
      trajectoryArmGoalRest(context, arm),
    );
  const entry: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> = {};
  for (const arm of written) {
    const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
      body,
      entered,
      limb(arm),
    );
    if (seed !== null) entry[limb(arm)] = seed;
  }
  const seeds: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> =
    trajectoryLimbSwivelsSwivels({
      body,
      posture: shown,
      limbs: written.map(limb),
      span: { start: 0, end: last },
      instants,
      entry,
    })(last);
  const near: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const held of written.map(limb)) {
    const seed: IAutoMovieSwivelSeed | undefined = seeds[held];
    if (seed !== undefined)
      near[held] = {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        prescribed: true,
      };
  }
  const pose: IAutoMoviePose = resolveHumanPosture(
    body,
    at,
    undefined,
    near,
  ).pose;
  for (const arm of written)
    out.set(limb(arm), humanArmAnglesAngles(pose, arm.side));
  return out;
}
