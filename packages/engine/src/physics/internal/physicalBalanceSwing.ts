import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieSamplePhysicalRecoveryGoal,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalStanceSwing } from "../AutoMovieEnginePhysicalStanceSwing";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import { physicalSegmentIndex } from "./physicalSegmentIndex";

export function physicalBalanceSwingImplementation(
  input: AutoMovieEnginePhysicalBalance.ISwingInput,
): AutoMovieEnginePhysicalBalance.ISwingResult {
  const { sense } = input;
  const state: IAutoMoviePhysicalRecoveryState = input.state;
  const goals: Record<string, IAutoMovieVector3> = {};
  const drives: AutoMovieEnginePhysicalBalance.IDrive[] = [];
  const lifted: IAutoMovieStepPlanner.IStep[] = AutoMovieEnginePhysics.physicalRecoverySwing(
    state,
  ).filter(
    (step: IAutoMovieStepPlanner.IStep): boolean => !state.seating?.[step.bone],
  );
  if (lifted.length === 0) return { state, goals, drives };
  const paths: IPhysicalBalanceSwingImplementationPath[] = [];
  for (const swing of lifted) {
    const limb: AutoMovieEnginePhysicalBalanceTypes.ILimb = sense.limb(
      swing.bone,
    );

    // The swinging limb's effective mass at its endpoint: the reaction its
    // path's acceleration asks of the stance (`AutoMovieEnginePhysicalStanceBalance`
    // `.swingMass`).
    const carried: number = AutoMovieEnginePhysicalStanceSwing.swingMass(
      sense.profile,
      sense.segments,
      limb,
    );
    const time: number = swing.end - swing.start;
    const rise: number =
      swing.to.clearance > 0
        ? swing.to.clearance
        : AutoMovieEnginePhysicalStanceSwing.clearance(
            time,
            sense.profile.mass,
            carried,
            sense.gravity,
            sense.policy.height,
          );
    const motion: IAutoMovieSamplePhysicalRecoveryGoal.IResult =
      AutoMovieEnginePhysics.samplePhysicalRecoveryGoal({
        swing,
        point: sense.authored(swing.bone),
        velocity: sense.velocities?.[swing.bone] ?? { x: 0, y: 0, z: 0 },
        height: rise,
        seconds: sense.seconds,
      });
    const lowered: number = sense.hang(limb);
    const point: IAutoMovieVector3 = {
      ...motion.point,
      y: motion.point.y + lowered,
    };
    goals[swing.bone] = point;
    paths.push({ height: rise, hang: lowered });
    const position: IAutoMovieVector3 = sense.actual(swing.bone);
    const force: IAutoMovieVector3 =
      AutoMovieEnginePhysicalStanceSwing.swingForce({
        mass: carried,
        gravity: sense.gravity,
        acceleration: motion.acceleration,
      });
    drives.push({ bone: swing.bone, point: position, force });
    input.trace?.push({
      kind: "swing",
      seconds: sense.seconds,
      bone: swing.bone,
      progress: (sense.seconds - swing.start) / time,
      duration: time,
      rise,
      hang: lowered,
      goal: { ...point },
      at: { ...position },
      goalVelocity: { ...motion.velocity },
      velocity: sense.segments[physicalSegmentIndex(sense.profile, swing.bone)]!.velocityAtPoint(position),
      force: { ...force },
    });
  }
  return {
    state,
    goals,
    drives,
    path: { ...paths[0]!, ...(paths[1] ? { pair: paths[1] } : {}) },
  };
}

interface IPhysicalBalanceSwingImplementationPath {
  height: number;
  hang: number;
}
