import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieSamplePhysicalRecoveryGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { prepareSamplePhysicalRecoveryGoal } from "../physical-recovery-steps/prepareSamplePhysicalRecoveryGoal";
import { clearancePhysicalStanceSwing } from "../physical-stance/clearancePhysicalStanceSwing";
import { preparePhysicalStanceSwingLeg } from "../physical-stance/preparePhysicalStanceSwingLeg";
import { swingPhysicalStanceSwingForce } from "../physical-stance/swingPhysicalStanceSwingForce";
import type { IPhysicalBalanceSwingImplementationPath } from "./IPhysicalBalanceSwingImplementationPath";
import type { IPhysicalBalanceSwingImplementationSwingLimb } from "./IPhysicalBalanceSwingImplementationSwingLimb";

export function preparePhysicalBalanceSwingImplementation(
  fixed: Pick<
    AutoMovieCorePhysicalBalanceTypes.ISense,
    "profile" | "segments" | "limbs" | "policy" | "gravity"
  >,
): (
  input: AutoMovieCorePhysicalBalance.ISwingInput,
) => AutoMovieCorePhysicalBalance.ISwingResult {
  const limbs: IPhysicalBalanceSwingImplementationSwingLimb[] = fixed.limbs.map(
    (
      limb: AutoMovieCorePhysicalBalanceTypes.ILimb,
    ): IPhysicalBalanceSwingImplementationSwingLimb => ({
      read: preparePhysicalStanceSwingLeg(fixed.profile, limb),
      rigid: fixed.segments[physicalSegmentIndex(fixed.profile, limb.bone)]!,
    }),
  );
  return (
    input: AutoMovieCorePhysicalBalance.ISwingInput,
  ): AutoMovieCorePhysicalBalance.ISwingResult => {
    const { sense } = input;
    const state: IAutoMoviePhysicalRecoveryState = input.state;
    const goals: Record<string, IAutoMovieVector3> = Object.create(null);
    const drives: AutoMovieCorePhysicalBalance.IDrive[] = [];
    const lifted: AutoMovieCorePhysicalBalance.ILimbStep[] = input.steps.filter(
    ({ step }: AutoMovieCorePhysicalBalance.ILimbStep): boolean =>
      !state.seating?.[step.bone],
  );
    if (lifted.length === 0) return { state, goals, drives };
    const paths: IPhysicalBalanceSwingImplementationPath[] = [];
    for (const { limb: place, step: swing } of lifted) {
      const { read, rigid }: IPhysicalBalanceSwingImplementationSwingLimb = limbs[place]!;

    // The swinging limb's effective mass at its endpoint: the reaction its
    // path's acceleration asks of the stance (`AutoMovieCorePhysicalStanceBalance`
    // `.swingMass`).
      const carried: number = read(sense.segments).mass;
      const duration: number = swing.end - swing.start;
      const rise: number =
      swing.to.clearance > 0
        ? swing.to.clearance
        : clearancePhysicalStanceSwing(
            duration,
            sense.profile.mass,
            carried,
            sense.gravity,
            sense.policy.height,
          );
      const motion: IAutoMovieSamplePhysicalRecoveryGoal.IResult =
      prepareSamplePhysicalRecoveryGoal({
        swing,
        height: rise,
      })({
        point: sense.authored(place),
        velocity: sense.velocities?.[swing.bone] ?? { x: 0, y: 0, z: 0 },
        time: sense.time,
      });
      const lowered: number = sense.hang(place);
      const point: IAutoMovieVector3 = {
        ...motion.point,
        y: motion.point.y + lowered,
      };
      goals[swing.bone] = point;
      paths.push({ height: rise, hang: lowered });
      const position: IAutoMovieVector3 = sense.actual(place);
      const force: IAutoMovieVector3 =
      swingPhysicalStanceSwingForce({
        mass: carried,
        gravity: sense.gravity,
        acceleration: motion.acceleration,
      });
      drives.push({ limb: place, point: position, force });
      input.trace?.push({
        kind: "swing",
        seconds: sense.time,
        bone: swing.bone,
        progress: (sense.time - swing.start) / duration,
        duration,
        rise,
        hang: lowered,
        goal: { ...point },
        at: { ...position },
        goalVelocity: { ...motion.velocity },
        velocity: rigid.velocityAtPoint(position),
        force: { ...force },
      });
    }
    return {
      state,
      goals,
      drives,
      path: { ...paths[0]!, ...(paths[1] ? { pair: paths[1] } : {}) },
    };
  };
}
