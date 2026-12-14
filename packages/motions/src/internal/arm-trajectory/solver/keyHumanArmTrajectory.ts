import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { prepareHumanArmPrescribed } from "./prepareHumanArmPrescribed";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { prepareKeyedHumanArmTransports } from "./prepareKeyedHumanArmTransports";
import { prepareTrackHumanArmHolds } from "./prepareTrackHumanArmHolds";

/**
 * A refused laid trajectory fitted again in closed form alone, with no
 * optimisation: its prescribed holds tracked on the swivel
 * (`prepareTrackHumanArmHolds`), then the transports it still fails keyed
 * between them (`prepareKeyedHumanArmTransports`), as MoveIt's Cartesian
 * interpolator adds an IK state where an interval fails its check
 * (moveit2 `moveit_core/robot_state/src/cartesian_interpolator.cpp`,
 * `validateAndImproveInterval`). The plan's other routes, such as separate
 * paths for a pair, take a trajectory this admits before solving anything.
 *
 * Parameter laid: The laid trajectory the model refused, with its reading.
 * Returns: The plan on the laid trajectory's frame grid; none where the laid
 *   trajectory carries no reading or neither stage admits it.
 */
export function keyHumanArmTrajectory(
  laid: IAdmittedHumanArmTrajectory,
): IHumanArmTrajectorySolved | undefined {
  if (laid.read.evaluation === undefined) return undefined;
  const c: IHumanArmTrajectoryModelContext = laid.read.context;
  const bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> =
    prepareBoundedHumanArmKnotRates(c);
  const prescribed: (g: number) => boolean = prepareHumanArmPrescribed(c);
  const tracked: IAdmittedHumanArmTrajectory = prepareTrackHumanArmHolds(
    c,
    prescribed,
    bounded,
  )(laid, laid.read.evaluation);
  if (tracked.admitted)
    return {
      trajectories: tracked.trajectories,
      state: { times: [...c.times], x: tracked.read.x, penalty: 0 },
    };
  const keyed: IHumanArmTrajectoryReading | undefined =
    prepareKeyedHumanArmTransports(c, prescribed)(
      laid.read.x,
      tracked.read,
      tracked.read.evaluation!,
    );
  return keyed === undefined || keyed.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE
    ? undefined
    : prepareHumanArmTrajectorySolved(c, bounded)(keyed.x);
}
