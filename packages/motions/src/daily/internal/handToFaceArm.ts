import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanHandToFaceArm,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchDrink,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanTouchDrinkDrinking } from "../../compose/internal/humanTouchDrinkDrinking";
import { humanTouchDrinkHeld } from "../../compose/internal/humanTouchDrinkHeld";
import { humanTouchLaidBend } from "../../compose/internal/humanTouchLaidBend";
import { humanTouchLaidRest } from "../../compose/internal/humanTouchLaidRest";
import { humanTouchArmReference } from "../../compose/internal/humanTouchArmReference";

/*
 * One hand's arm at the face.
 *
 * A held vessel is carried upright and brought to the face as a drinker holds
 * it: leaned toward the lips as little as lets the arm stay low, and turned the
 * way its arm then meets it best. Its elbow is hinted where the arm hangs,
 * moved into the drinking range where it lies outside, the hint its drinking
 * arm was found with, so the arm shown is the one admitted. A vessel held as
 * the grasp it was taken up by presents it (`own`) has its turn in the hand
 * fixed, so only its lean toward the lips is sought, with the grasp's elbow
 * hint: the same drink takes the same arm however the vessel came to the hand.
 * Parameter props: The hand and its place.
 * Returns: For the entry with the head at the face and the entry with the head
 * turned, the arm.
 */
export function prepareHandToFaceArm(
  props: IAutoMovieMotionHumanHandToFaceArm.IProps,
): (
  atFace: IAutoMovieMotionHumanPosture,
  turned: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanHandToFaceArm.IArm {
  const { body, side, effector, place, tangent, own } = props;
  const lay: IAutoMovieMotionHumanTouch.ITouch["lay"] = props.upright
    ? "upright"
    : "tangent";
  const drinks: boolean =
    props.upright && (own !== null || props.drink === undefined);
  return (
    atFace: IAutoMovieMotionHumanPosture,
    turned: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanHandToFaceArm.IArm => {
    // The place at the face and, for a held vessel, where it is held while
    // the drinker drinks: each read once, since over a carrier a read
    // resolves the posture.
    const at: Pick<IAutoMovieMotionHumanTarget.IPlace, OfAt> = place(atFace, 0);
    const after: IAutoMovieMotionHumanTouchDrink.IAfter | undefined = drinks
      ? { posture: turned, place: place(turned, 0) }
      : undefined;
    const vessel: IAutoMovieMotionHumanTouchDrink.IDrink | undefined =
      props.drink ??
      (props.upright && own === null
        ? humanTouchDrinkDrinking(
            body,
            atFace,
            side,
            effector,
            at,
            AutoMovieMotionHumanBend.hang(body, atFace, side),
            after!,
          )
        : undefined);
    const tipped: IAutoMovieMotionHumanTouchDrink.IHeld | undefined =
      own === null
        ? undefined
        : props.upright
          ? humanTouchDrinkHeld(
              body,
              atFace,
              side,
              effector,
              at,
              own.bend,
              own.wrist.rotation,
              after!,
            )
          : { lean: 0, goal: { ...own.wrist, bend: own.bend } };
    const lean: number | undefined = vessel?.lean ?? tipped?.lean;
    const facing: IAutoMovieVector3 | undefined = vessel?.facing;
    // A hand neither holding its grasp nor drinking from a vessel lays its
    // arm by the least strain, with no facing or lean to keep.
    const bend: IAutoMovieVector3 =
      own?.bend ??
      vessel?.bend ??
      humanTouchLaidBend(
        body,
        atFace,
        side,
        effector,
        at,
        tangent,
        lay,
        undefined,
        "natural",
      );
    const goal: IAutoMovieHumanLimbGoal =
      tipped === undefined
        ? humanTouchLaidRest(
            body,
            atFace,
            side,
            effector,
            at,
            tangent,
            bend,
            lay,
            facing,
            undefined,
            undefined,
            vessel?.lean,
          )
        : tipped.goal;
    const reference: IAutoMovieMotionHumanHandToFaceArm.IArm["reference"] =
      humanTouchArmReference(body, atFace, side, goal);
    return {
      lay,
      bend,
      reference,
      goal,
      ...(lean === undefined ? {} : { lean }),
      ...(facing === undefined ? {} : { facing }),
    };
  };
}

/*
 * The alternatives of `OfAt`'s site.
 */
type OfAt = "point" | "normal";
