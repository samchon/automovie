import { meetHumanSeatedReachGoal } from "../../internal/seated-reach/meetHumanSeatedReachGoal";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineCompositionPose,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolveMutualGoal,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../../compose/internal/HUMAN_TARGET_DEFAULTS";
import { HumanGraspTarget } from "../../compose/internal/HumanGraspTarget";
import { prepareHumanGraspSpan } from "../../compose/internal/prepareHumanGraspSpan";
import { prepareHumanTimingAimed } from "../../compose/internal/prepareHumanTimingAimed";
import { HumanHand } from "../../posture/internal/HumanHand";

import { handshake } from "./handshake";

/*
 * The meeting of a handover (`motionMeeting`): one record for the
 * giver and the receiver, the single owner of where the object's receiving grip
 * is handed over and of each partner's seat. The place is the mutual goal of
 * both acting shoulders (`resolveMutualGoal` with the handshake's comfortable
 * reach, the receiver's to the receiving grip and the giver's to the palm that
 * holds the prop and goes with it) at the exchange height
 * (`HumanHandover.EXCHANGE`); a seated pair whose arms alone cannot meet leans
 * its trunks forward over the seat by the least common share of each one's
 * room that lets them
 * (`HumanSeatedReach.goal`, Chan and Dubey 1995), and a pair even the full lean
 * cannot bring together is refused with the mutual goal's own error.
 */
export namespace HumanHandoverMeeting {
  /*
   * The giver's role.
   */
  export const GIVER: string = "giver";

  /*
   * The receiver's role.
   */
  export const RECEIVER: string = "receiver";

  /*
   * The mutual goal's inputs of a handover: the height the receiving grip lands
   * at and both acting arms.
   */
  export interface IGoal {
    /*
     * The receiving grip's height, world metres.
     */
    height: number;

    /*
     * The giver's acting arm.
     */
    a: IAutoMovieResolveMutualGoal.ISide;

    /*
     * The receiver's acting arm.
     */
    b: IAutoMovieResolveMutualGoal.ISide;
  }

  /*
   * The mutual goal's inputs from both partners as they stand.
   * Parameter exchange: The object's middle's height as a share of the partners'
   * mean sternum height (`HumanHandover.EXCHANGE`).
   * Returns: From both partners' bodies and acting sides, then from the
   * partners as they stand, the prop, its frame and the receiving grip, the
   * height and both arms.
   */
  export function prepareGoal(
    exchange: number,
  ): (
    giver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
    receiver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
  ) => (input: Pick<IAutoMovieMotionHumanHandover.IInput, GoalInput>) => IGoal {
    const span: ReturnType<typeof prepareHumanGraspSpan> = prepareHumanGraspSpan(
      { x: 0, y: 1, z: 0 },
    );
    return (
      giver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
      receiver: Pick<IAutoMovieMotionHumanHandover.IPerson, PersonBody>,
    ) => {
      const giverArm: ReturnType<typeof handshake.prepareArm> =
        handshake.prepareArm(giver.body, giver.side);
      const receiverArm: ReturnType<typeof handshake.prepareArm> =
        handshake.prepareArm(receiver.body, receiver.side);
      const giverSternum: ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        giver.body.surfaces.regions.sternum,
      );
      const receiverSternum: ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
        receiver.body.surfaces.regions.sternum,
      );
      const giverPalm: ReturnType<typeof HumanHand.prepareFrame> =
        HumanHand.prepareFrame(giver.body, giver.side, "palm");
      return (
        input: Pick<IAutoMovieMotionHumanHandover.IInput, GoalInput>,
      ): IGoal => {
        const atStart: IAutoMovieMotionHumanGrasp.ITarget = HumanGraspTarget(
        input.prop,
        input.handle,
      ).at(input.frame);
        const [bottom, top]: readonly [number, number] = span(
          atStart.colliders,
        );
      // An object offered by a hook grip hangs from the hooked fingers (a
      // tote by its strap, Napier 1956's hook grip, which carries a hanging
      // load): the hands meet at the exchange height and the object hangs
      // below them. Any other is handed with its middle there.
        const exchanged: number =
        (exchange *
          (giverSternum(
            input.giver.bones[
              AutoMovieEngineBoneIndex[giver.body.surfaces.regions.sternum.bone]
            ]!,
          ).point.y +
            receiverSternum(
              input.receiver.bones[
                AutoMovieEngineBoneIndex[
                  receiver.body.surfaces.regions.sternum.bone
                ]
              ]!,
            ).point.y)) /
        2;
      // The receiver's palm comes to the receiving grip, but the giver's holds
      // the prop elsewhere and goes with it, the prop offered unturned
      // (`HumanHandover.plan` moves the giver's hand by the grip's shift). So
      // the giver's reach bounds that palm, a fixed offset from the grip: the
      // mutual goal reads the giver's shoulder moved back by it.
        const held: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          giverPalm(input.giver.bones).point,
          atStart.point,
        );
        return {
        height:
          atStart.grip === "hook"
            ? exchanged
            : exchanged - ((bottom + top) / 2 - atStart.point.y),
        a: giverArm(
          AutoMovieEngineVector3.subtract(
            input.giver.bones[
              AutoMovieEngineBoneIndex[`${input.giver.side}UpperArm`]
            ]!.worldPosition,
            held,
          ),
        ),
        b: receiverArm(
          input.receiver.bones[
            AutoMovieEngineBoneIndex[`${input.receiver.side}UpperArm`]
          ]!.worldPosition,
        ),
      };
      };
    };
  }

  /*
   * The meeting kind of a handover.
   * Parameter props: Each partner's acting hand, the prop with its frame at the
   * start and the receiving grip, and the exchange share.
   * Returns: The kind: the contact `meet`, where the receiving grip is handed
   * over.
   */
  export function kind(props: IKindProps): IAutoMovieMotionMeetingKind {
    // The exchange share is fixed by the handover; the partners come with the
    // roles.
    const goalOf: ReturnType<typeof prepareGoal> = prepareGoal(props.exchange);
    const aimed: ReturnType<typeof prepareHumanTimingAimed> =
      prepareHumanTimingAimed(0);
    function person(
      role: IAutoMovieMotionMeetingRole,
    ): IAutoMovieMotionHumanHandover.IPerson {
      return {
        body: role.body,
        side: role.name === GIVER ? props.giver : props.receiver,
        bones: role.bones,
      };
    }
    return {
      name: "handover",
      roles: [GIVER, RECEIVER],
      contacts: { meet: HUMAN_TARGET_DEFAULTS.ahead },
      place: (
        roles: readonly IAutoMovieMotionMeetingRole[],
      ): Record<string, IAutoMovieVector3> => {
        const giver: IAutoMovieMotionMeetingRole = roles.find(
          (r: IAutoMovieMotionMeetingRole): boolean => r.name === GIVER,
        )!;
        const receiver: IAutoMovieMotionMeetingRole = roles.find(
          (r: IAutoMovieMotionMeetingRole): boolean => r.name === RECEIVER,
        )!;
        const giverPerson: IAutoMovieMotionHumanHandover.IPerson =
          person(giver);
        const receiverPerson: IAutoMovieMotionHumanHandover.IPerson =
          person(receiver);
        const inputs: IGoal = goalOf(giverPerson, receiverPerson)({
          giver: giverPerson,
          receiver: receiverPerson,
          prop: props.prop,
          frame: props.frame,
          handle: props.handle,
        });
        const mutual: ReturnType<
          typeof AutoMovieEngineCompositionPose.prepareMutualGoal
        > = AutoMovieEngineCompositionPose.prepareMutualGoal(inputs);
        return {
          meet: meetHumanSeatedReachGoal(
            [giver, receiver],
            [inputs.a, inputs.b],
            (
              a: IAutoMovieResolveMutualGoal.ISide,
              b: IAutoMovieResolveMutualGoal.ISide,
            ): IAutoMovieVector3 => mutual(a.shoulder, b.shoulder).point,
          ),
        };
      },
      timing: (
        role: IAutoMovieMotionMeetingRole,
      ): IAutoMovieMotionMeetingTiming => {
        const side: AutoMovieHumanSide =
          role.name === GIVER ? props.giver : props.receiver;
        const reach: number = aimed(
          handshake.prepareArm(
            role.body,
            side,
          )(
            role.bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!
              .worldPosition,
          ).reach,
        );
        return { ready: reach, stroke: reach, relax: reach };
      },
    };
  }
}

/*
 * The record of `IKindProps`'s site.
 */
type IKindProps = {
  giver: AutoMovieHumanSide;
  receiver: AutoMovieHumanSide;
  prop: IAutoMovieMotionHumanProp;
  frame: IAutoMovieRigidTransform;
  handle: string;
  exchange: number;
};

/*
 * The alternatives of `GoalInput`'s site.
 */
type GoalInput = "giver" | "receiver" | "prop" | "frame" | "handle";

/*
 * What the arm of a partner is prepared from.
 */
type PersonBody = "body" | "side";
