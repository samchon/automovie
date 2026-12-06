import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPropReader, AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieRigidTransform, AutoMovieGripKind, IAutoMovieAffordance, IAutoMovieMotionHumanHand } from "@automovie/interface";
import { HumanGraspTarget } from "../../grasp-target/HumanGraspTarget";
import { prepareHumanGraspHand } from "../../grasp-target/prepareHumanGraspHand";
import { preparePickUpPostureShoulder } from "../../prop-handling/preparePickUpPostureShoulder";
import type { IWardrobePropParams } from "../../apparel/hands/IWardrobePropParams";
import { readWardrobeAffordance } from "../../apparel/hands/readWardrobeAffordance";

/**
 * At removal, take the heel counter's side as a pick up takes a handle
 * (`humanGraspHand`): the hand from the grip's outer side, wrapped about its
 * line, so taking off and putting on hold the footwear alike.
 */
export function prepareGripFrame(
  context: IAutoMovieMotionHumanActionContext<IWardrobePropParams>,
  prop: IAutoMovieMotionHumanPropReader["prop"],
  hand: AutoMovieHumanSide,
  site: IAutoMovieVector3,
): (shoe: IAutoMovieRigidTransform) => {
  frame: IAutoMovieRigidTransform;
  site: string;
  grip: AutoMovieGripKind;
} {
  const { body, entry }: typeof context = context;
  // Choose the heel counter side that faces the working shoulder.
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    preparePickUpPostureShoulder(context, hand)(entry.posture),
    preparePickUpPostureShoulder(
      context,
      hand === "left" ? "right" : "left",
    )(entry.posture),
  );
  const grasp: ReturnType<typeof prepareHumanGraspHand> = prepareHumanGraspHand(
    body,
    hand,
  );
  const targets: Map<string, ReturnType<typeof HumanGraspTarget>> = new Map();
  return (shoe) => {
    const left: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(shoe.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      toward,
    );
    const id: string = left >= 0 ? "heelLeft" : "heelRight";
    let target: ReturnType<typeof HumanGraspTarget> | undefined = targets.get(
      id,
    );
    if (target === undefined) {
      const hold: IAutoMovieAffordance = readWardrobeAffordance(prop, id, "handle");
      target = HumanGraspTarget(prop, hold.id);
      targets.set(id, target);
    }
    const held = target.at(shoe);
    const wrist: IAutoMovieMotionHumanHand.IWrist = grasp(held);
    return {
      frame: {
        position: AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, site),
        ),
        rotation: wrist.rotation,
      },
      site: id,
      grip: held.grip,
    };
  };
}
