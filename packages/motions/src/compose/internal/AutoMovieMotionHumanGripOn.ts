import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { AutoMovieMotionHumanContact } from "./AutoMovieMotionHumanContact";

/*
 * A hand holding a prop's affordance, read at a film second from the prop's
 * displayed frame: the one source a holding law asks for where the hand goes,
 * how it is turned, what it may turn and slide freely, and how wide it opens on
 * the way. The grip socket lies on the affordance point with the palm facing
 * into the part along its approach and the wrapped axis along the fingers'
 * forward (`HumanGrasp.hand`, `AutoMovieAffordanceKind`'s convention); the
 * contact is the grasped part's centre carried into the closed hand's frame,
 * so a free turn about the wrapped axis turns the hand about the part
 * (`AutoMovieMotionHumanContact.freedom`). The goal is exact: a grip the arm
 * cannot reach is refused with its shortfall. The digits' closure and the
 * alternatives among grips are the grasp's own (`HumanGrasp`) and are added by
 * its owner.
 */
export namespace AutoMovieMotionHumanGripOn {
  /*
   * The grip at a second.
   * Parameter context: The action's context, for the prop.
   * Parameter body: The body.
   * Parameter grip: The prop, its affordance, the hand and the grip.
   * Parameter seconds: Film seconds.
   * Returns: The arm's goal, its target and the opening.
   * Refuses, on the axis "affordance", when the prop declares no such
   * affordance.
   */
  export function at(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
    body: IAutoMovieMotionHumanBody,
    grip: IGrip,
    seconds: number,
  ): IHeld {
    const affordance: IAutoMovieAffordance | undefined = context
      .prop(grip.subject)
      .prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === grip.affordance,
      );
    if (affordance === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "affordance",
        value: grip.affordance,
        feasible: null,
        reason: `the prop ${grip.subject} declares no affordance ${grip.affordance}`,
        fix: "name an affordance the prop declares",
      });
    const target: IAutoMovieMotionHumanGrasp.ITarget = HumanGrasp.target(
      context,
      grip.subject,
      grip.affordance,
      seconds,
    );
    const wrist: IAutoMovieMotionHumanHand.IWrist = HumanGrasp.hand(
      body,
      grip.side,
      target,
    );
    const kind: AutoMovieGripKind = grip.kind ?? target.grip;
    return {
      // The hand holds the part: a contact, met exactly or refused with its
      // shortfall, never clamped short of it (`IAutoMovieHumanLimbGoal.reach`).
      goal: {
        reach: "exact",
        point: wrist.point,
        rotation: wrist.rotation,
        bend: grip.bend,
        contact: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(wrist.rotation),
          AutoMovieEngineVector3.subtract(target.point, wrist.point),
        ),
        freedom: AutoMovieMotionHumanContact.freedom({
          body,
          side: grip.side,
          affordance,
          grip: kind,
          axis: target.axis,
          hand: wrist.rotation,
        }),
      },
      target,
      aperture: target.width,
    };
  }

  /*
   * A hand holding an affordance.
   */
  export interface IGrip {
    /*
     * The prop.
     */
    subject: string;
    /*
     * The affordance id on the prop.
     */
    affordance: string;
    /*
     * The hand.
     */
    side: AutoMovieHumanSide;
    /*
     * The grip kind; the affordance's own when absent.
     */
    kind?: AutoMovieGripKind;
    /*
     * The elbow hint the law gives the arm, world metres.
     */
    bend: IAutoMovieVector3;
  }

  /*
   * A grip resolved at a second.
   */
  export interface IHeld {
    /*
     * The arm's goal: the wrist, the hand's rotation, the contact on the part
     * and the contact's freedom.
     */
    goal: IAutoMovieHumanLimbGoal;
    /*
     * The affordance as a grasp target.
     */
    target: IAutoMovieMotionHumanGrasp.ITarget;
    /*
     * How wide the hand opens on the way, metres: the grasped width.
     */
    aperture: number;
  }
}
