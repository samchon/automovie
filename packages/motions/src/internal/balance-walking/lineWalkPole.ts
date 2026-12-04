import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLineWalk,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
  IAutoMovieAffordance,
} from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";

import type { ILineWalkPoleHeld } from "./ILineWalkPoleHeld";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Read a pole's grips.
 * Parameter context: The walk's context.
 * Parameter subject: The pole's scene id.
 * Parameter start: The hips' frame as the walk starts.
 * Returns: The contacts and the goals.
 * When the pole declares no left or right grip.
 */
export function lineWalkPole(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLineWalk.IParams>,
  subject: string,
  start: IAutoMovieMotionHumanFrame,
): ILineWalkPoleHeld {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const placed: IAutoMovieRigidTransform = read.frame(context.offset);
  const toStart: ReturnType<typeof prepareHumanFrameLocal> =
    prepareHumanFrameLocal(start);
  const grips: Record<AutoMovieHumanSide, ILocal> = {
    left: local(read, placed, subject, "leftGrip", toStart),
    right: local(read, placed, subject, "rightGrip", toStart),
  };
  const goalOf: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmTargetGoal>
  > = {
    left: prepareHumanArmTargetGoal(context.body, "left"),
    right: prepareHumanArmTargetGoal(context.body, "right"),
  };
  const rotate: Record<
    AutoMovieHumanSide,
    ReturnType<typeof HumanHand.prepareRotation>
  > = {
    left: HumanHand.prepareRotation("left"),
    right: HumanHand.prepareRotation("right"),
  };
  return {
    contacts: (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: side === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject },
      }),
    ),
    limbs: (
      frame: IAutoMovieMotionHumanFrame,
    ): IAutoMovieMotionHumanPosture["limbs"] => {
      function goal(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
        const point: IAutoMovieVector3 = prepareHumanFramePoint(frame)(
          grips[side].point,
        );
        return goalOf[side]({
          surface: "grip",
          shape: "fist",
          point,
          // An overhand grip: the fingers ahead over the pole, the palm down.
          rotation: rotate[side]({
            fingers: humanFrameForward(frame.yaw),
            palm: { x: 0, y: -1, z: 0 },
          }),
          bend: AutoMovieEngineVector3.add(
            point,
            prepareHumanFramePoint({
              origin: { x: 0, y: 0, z: 0 },
              yaw: frame.yaw,
            })({ x: side === "left" ? 0.3 : -0.3, y: -0.2, z: -0.2 }),
          ),
        });
      }
      return { leftArm: goal("left"), rightArm: goal("right") };
    },
  };
}

/**
 * A grip's point in the hips' start frame.
 */
function local(
  read: IAutoMovieMotionHumanPropReader,
  placed: IAutoMovieRigidTransform,
  subject: string,
  id: string,
  toStart: ReturnType<typeof prepareHumanFrameLocal>,
): ILocal {
  const found: IAutoMovieAffordance | undefined = (
    read.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.id === id);
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "pole",
      value: subject,
      reason: `${subject} declares no ${id}`,
      fix: "hold a pole that declares a leftGrip and a rightGrip",
    });
  const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    placed.position,
    AutoMovieEngineQuaternion.rotateVector(
      placed.rotation,
      found.frame.translation,
    ),
  );
  return { point: toStart(world) };
}

/**
 * A grip held in the hips' frame.
 */
interface ILocal {
  /*
   * The grip's point in the frame.
   */
  point: IAutoMovieVector3;
}
