import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHeldUse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IHumanGraspFrame } from "../../compose/internal/IHumanGraspFrame";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HUMAN_GRASP_TURNS } from "../../compose/internal/HUMAN_GRASP_TURNS";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { humanHandForm } from "../../compose/internal/humanHandForm";
import { motionHumanArmStated } from "../../compose/internal/motionHumanArmStated";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanGraspHand } from "../../compose/internal/prepareHumanGraspHand";
import { prepareHumanGraspReachAround } from "../../compose/internal/prepareHumanGraspReachAround";
import { prepareHumanGraspSearch } from "../../compose/internal/prepareHumanGraspSearch";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * The other hand on a held tool's other handle: its reach, hold and return
 * planned as one trajectory over the span the act's own weight states
 * (`motionHumanArmStated`), from its entry angles to the grasp of
 * that handle where the holding hand's goal puts the tool at each second, so
 * it meets the tool as the tool arrives and leaves it as it goes. The turn
 * about the handle is chosen once, the one the arm reaches best with the tool
 * at its use (`humanGraspReachable`), and the arm is held to that solution.
 * Parameter props: The act's context and clock, the holding hand and its goal,
 * the tool, the other handle, the tool's pose at its use and the weight.
 * Returns: The other arm and its fingers, the arm carrying the grip's window
 * from `ready` to `relax`.
 * When the holding hand does not hold the prop, or the
 * prop lacks the handle or colliders.
 */
export function prepareHeldUseSecondHand(
  props: IAutoMovieMotionHumanHeldUse.ISecondProps,
): IAutoMovieMotionHumanPrimitive[] {
  const { context, clock } = props;
  const body: IAutoMovieMotionHumanBody = context.body;
  const other: AutoMovieHumanSide = props.side === "right" ? "left" : "right";
  const place: ReturnType<typeof prepareHumanGraspHand> =
    prepareHumanGraspHand(body, other);
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    props.side,
    props.prop,
  );
  const record: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    HumanHand.prepareOffset(body, props.side, "grip")().point,
    held.frame.position,
  );

  // The other handle where a wrist of the holding hand puts the tool.
  const prepared: ReturnType<typeof HumanGraspTarget> = HumanGraspTarget(
    record,
    props.handle,
  );
  function target(wrist: IAutoMovieMotionHumanHand.IWrist): IHumanGraspFrame {
    return prepared.frame({
      position: AutoMovieEngineVector3.add(
        wrist.point,
        AutoMovieEngineQuaternion.rotateVector(wrist.rotation, socket),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          wrist.rotation,
          held.frame.rotation,
        ),
      ),
    });
  }

  // The turn about the handle the other arm reaches best with the tool
  // at its use, and the elbow the arm takes there, carried with the body
  // as the place it falls back to where no place is legal.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const used: IHumanGraspFrame = target(props.key.wrist);
  const around: ReturnType<typeof prepareHumanGraspReachAround> =
    prepareHumanGraspReachAround(used);
  const chosen: IAutoMovieMotionHumanGrasp.IReach = prepareHumanGraspSearch(
    body,
    other,
  )(
    entry,
    AutoMovieMotionHumanBend.prepareHang(body, other)(entry),
  )(
    (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist =>
      place(around(turn), tilt),
    [0],
    undefined,
    HUMAN_GRASP_TURNS,
  );
  const hint: IAutoMovieVector3 = prepareHumanFrameLocal({
    origin: entry.root,
    yaw: entry.yaw,
  })(
    preparePoseBones(body, [`${other}LowerArm`])(chosen.pose)[
      AutoMovieEngineBoneIndex[`${other}LowerArm`]
    ]!.worldPosition,
  );
  // The other hand's reach, hold and return, as its weight states them.
  const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined =
    motionHumanArmStated(props.weight, 0, clock.end);
  const arm: IAutoMovieMotionHumanPrimitive = humanArmCarryCarried({
    body,
    side: other,
    start: 0,
    end: clock.end,
    rest: prepareHumanArmAnglesAngles(other)(context.entry.pose),
    weight: props.weight,
    ...(span === undefined ? {} : { span }),
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const first: IAutoMovieHumanLimbGoal = props.goal(posture, t);
      const wrist: IAutoMovieMotionHumanHand.IWrist = place(
        prepareHumanGraspReachAround(
          target({
            point: first.point,
            rotation: first.rotation ?? props.key.wrist.rotation,
          }),
        )(chosen.turn),
        chosen.tilt,
      );
      return {
        point: wrist.point,
        rotation: wrist.rotation,
        bend: prepareHumanFramePoint({
          origin: posture.root,
          yaw: posture.yaw,
        })(hint),

        // The elbow is left to the body, on the grasp's own side
        // (`reference`): the one place an elbow is chosen.
        elbow: "strain",
        reference: chosen.reference,
      };
    },
  });
  return [
    {
      ...arm,
      contacts: [
        {
          part: `${other}Hand`,
          kind: "grip",
          start: clock.time("ready") / clock.end,
          end: clock.time("relax") / clock.end,
          support: { kind: "prop", subject: props.prop },
        } satisfies IAutoMovieMotionHumanContactWindow,
      ],
    },
    humanHandForm(clock, other, ["start", "ready"], ["relax", "end"], "fist"),
  ];
}
