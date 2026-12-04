import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { prepareHumanHeldGrasped } from "../../compose/internal/prepareHumanHeldGrasped";
import { readStrikingHeldFrame } from "../striking-held/readStrikingHeldFrame";

/*
 * The grip a candidate grasp would take on a prop, as an action asked for its
 * demands reads it: the prop rigid in the hand the arm shows for the
 * candidate, read as a held tool (`readStrikingHeldTool`), with the posture the
 * grasping action leaves the body in.
 * Parameter context: The grasping action's context.
 * Parameter prop: The prop.
 * Parameter side: The hand.
 * Parameter posture: The posture the grasping action leaves the body in with that
 * grasp.
 * Parameter closure: The prop's world frame at closure, or the entry frame when
 * omitted.
 * Returns: For the hand the arm shows for a candidate grasp, the grip.
 */
export function prepareGraspDemandGrip(
  context: Pick<IAutoMovieMotionHumanActionContext, GripContext>,
  prop: string,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  closure?: IAutoMovieRigidTransform,
): (
  shown: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanActionLaw.IGrip {
  const held: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const world: IAutoMovieRigidTransform =
    closure ?? held.frame(context.offset);
  const affordances: readonly IAutoMovieAffordance[] =
    held.prop.affordances ?? [];
  const grasp: ReturnType<typeof prepareHumanHeldGrasped> =
    prepareHumanHeldGrasped(context.body, side, prop, world, affordances);
  return (
    shown: IAutoMovieMotionHumanHand.IWrist,
  ): IAutoMovieMotionHumanActionLaw.IGrip => {
    const grasped: IAutoMovieMotionHumanHeld.IHeld = grasp(shown);
    return {
      prop,
      side,
      tool: (
        points: IAutoMovieMotionHumanStrikingHeld.IPoints,
      ): IAutoMovieMotionHumanStrikingHeld.ITool =>
        readStrikingHeldFrame(grasped, points),
      posture,
    };
  };
}

/*
 * The alternatives of `GripContext`'s site.
 */
type GripContext = "body" | "prop" | "offset";
