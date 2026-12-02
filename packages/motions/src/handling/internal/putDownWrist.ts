import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPutDown,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmReachAttitude } from "../../compose/internal/humanArmReachAttitude";
import { preparePutDownTarget } from "../../compose/internal/putDownTarget";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanGraspSearch } from "../../compose/internal/HumanGraspSearch";
import { pickUpPosture } from "./pickUpPosture";
import { putDown } from "./putDown";

/*
 * The wrist a put down lays its prop with: the rigid hand-to-prop offset the
 * grip keeps (the displayed hand and prop at the start), then the hand that
 * holds the prop at its destination by that offset. A declared resting attitude
 * is laid exactly, at the asked heading or the nearest the arm meets
 * (`humanArmReachAttitude`); a placement on the performer's
 * bone or another prop's socket is laid on that frame; a free placement keeps
 * an authored heading, or rests at whichever heading the arm can lay it down at
 * exactly (`HumanGraspSearch` over `putDown.HEADINGS`).
 * Parameter context: The put down's context.
 * Parameter side: The holding hand.
 * Parameter body: The performer's body.
 * Parameter held: The entry posture.
 * Parameter rested: How far from its socket, world metres, a prop set through
 * an opening rests (`putDownAperture`); on the socket when absent.
 * Returns: The hand, the grip's offset, the elbow's hint, the destination's
 * kind and the chosen wrist.
 * When no destination is named.
 */
export function putDownWrist(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  side: AutoMovieHumanSide,
  body: IAutoMovieMotionHumanBody,
  held: IAutoMovieMotionHumanPosture,
  rested?: IAutoMovieVector3,
): putDownWrist.IWrist {
  // The hand-to-prop offset the grip keeps, from the displayed frames now.
  const handBone: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
  const hand: IAutoMovieResolvedBone = preparePoseBones(body, [handBone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[handBone]]!;
  const prop: IAutoMovieRigidTransform = context
    .prop(context.params.prop)
    .frame(context.offset);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  const offset: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(prop.position, hand.worldPosition),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, prop.rotation),
  };

  // The prop's resting frame, then the hand that holds it there.
  function heading(q: IAutoMovieQuaternion): number {
    const f: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(q, {
      x: 0,
      y: 0,
      z: 1,
    });
    return (Math.atan2(f.x, f.z) * 180) / Math.PI;
  }
  // Turn the prop's declared rest attitude to the requested heading.
  const authored: IAutoMovieQuaternion = context.prop(context.params.prop).prop
    .frame.rotation;
  const declaredHeading: number = heading(authored);
  const unhold: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    offset.rotation,
  );
  const aboutUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function holding(yaw: number): IAutoMovieMotionHumanHand.IWrist {
    const rest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        aboutUp(yaw - declaredHeading),
        authored,
      ),
    );
    const r: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(rest, unhold),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        context.params.to!,
        AutoMovieEngineQuaternion.rotateVector(r, offset.position),
      ),
      rotation: r,
    };
  }

  // An authored heading is kept; otherwise the prop may rest at whichever
  // heading the arm can lay it down at exactly.
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    body,
    side,
  )(held);
  const on: IAutoMovieMotionHumanPutDown.IParams["on"] = context.params.on;
  const onto: IAutoMovieMotionHumanPutDown.IParams["onto"] =
    context.params.onto;
  const socket: IAutoMovieRigidTransform | undefined = preparePutDownTarget(
    context,
  )((): IAutoMoviePose => context.entry.pose);
  const wearing: IAutoMovieRigidTransform | undefined =
    socket === undefined || rested === undefined
      ? socket
      : {
          position: AutoMovieEngineVector3.add(socket.position, rested),
          rotation: socket.rotation,
        };
  if (wearing === undefined && context.params.to === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: "absent",
      feasible: { kind: "alternatives", values: ["at", "on", "onto"] },
      reason:
        "a put down names where the prop goes: a place, a bone or another prop's socket",
      fix: "give `at`, a world point, `on`, a bone of the performer and the prop's frame on it, or `onto`, another prop's socket",
    });
  // A declared resting attitude is laid exactly, through the same grip.
  const attitude: IAutoMovieQuaternion | undefined =
    wearing === undefined ? context.params.rotation : undefined;
  const chosen: IAutoMovieMotionHumanHand.IWrist =
    attitude !== undefined
      ? ((): IAutoMovieMotionHumanHand.IWrist => {
          const asked: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.normalize(attitude),
                unhold,
              ),
            );
          function at(r: IAutoMovieQuaternion): IAutoMovieVector3 {
            return AutoMovieEngineVector3.subtract(
              context.params.to!,
              AutoMovieEngineQuaternion.rotateVector(r, offset.position),
            );
          }
          // An authored resting attitude with no authored heading rests
          // alike at any heading about the vertical (a card face up): the
          // hand takes the heading nearest the asked one at which the arm
          // meets the attitude, or the placement is refused
          // (`AutoMovieMotionHumanArmReach`). An authored heading is laid
          // exactly.
          const r: IAutoMovieQuaternion =
            context.params.yaw !== undefined
              ? asked
              : prepareHumanArmReachAttitude({
                  body,
                  side,
                  name: "rotation",
                })({
                  posture: held,
                  bend,
                  requested: asked,
                  axis: { x: 0, y: 1, z: 0 },
                  wrist: at,
                }).rotation;
          return { point: at(r), rotation: r };
        })()
      : wearing !== undefined
        ? ((): IAutoMovieMotionHumanHand.IWrist => {
            const r: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                wearing.rotation,
                AutoMovieEngineQuaternion.inverse(offset.rotation),
              ),
            );
            return {
              point: AutoMovieEngineVector3.subtract(
                wearing.position,
                AutoMovieEngineQuaternion.rotateVector(r, offset.position),
              ),
              rotation: r,
            };
          })()
        : context.params.yaw === undefined
          ? ((): IAutoMovieMotionHumanHand.IWrist => {
              const carriedHeading: number = heading(prop.rotation);
              // Each heading changes only the wrist goal. The search can
              // bind the fixed posture and observe only the working arm.
              return prepareHumanGraspSearch(body, side, true)(held, bend)(
                (turn: number) => holding(carriedHeading + turn),
                [0],
                undefined,
                // Every heading is available, nearest the prop's own first.
                putDown.HEADINGS,
                undefined,
                // A turn outside the arm is tried only if every turn is.
                pickUpPosture.prepareReaches(context, side)(
                  context.entry.posture,
                ),
              ).wrist;
            })()
          : holding(context.params.yaw);
  return { hand, offset, bend, on, onto, attitude, chosen };
}

/*
 * The records of putDownWrist.
 */
export namespace putDownWrist {
  /*
   * The wrist a put down lays its prop with, and what it was chosen from.
   */
  export interface IWrist {
    /*
     * The holding hand at the start, displayed.
     */
    hand: IAutoMovieResolvedBone;

    /*
     * The prop in the hand's frame, the grip's rigid offset.
     */
    offset: IAutoMovieRigidTransform;

    /*
     * The elbow's hint, world.
     */
    bend: IAutoMovieVector3;

    /*
     * The bone of the performer the prop is put on, if any.
     */
    on: IAutoMovieMotionHumanPutDown.IParams["on"];

    /*
     * The other prop's socket the prop is set on, if any.
     */
    onto: IAutoMovieMotionHumanPutDown.IParams["onto"];

    /*
     * The authored resting attitude laid exactly, if any.
     */
    attitude: IAutoMovieQuaternion | undefined;

    /*
     * The placing wrist.
     */
    chosen: IAutoMovieMotionHumanHand.IWrist;
  }
}
