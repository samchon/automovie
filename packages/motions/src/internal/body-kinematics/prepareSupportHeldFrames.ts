import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { PrepareSupportHeldFramesSocket } from "../locomotion/PrepareSupportHeldFramesSocket";
import type { SupportContactForm } from "../../internal/support-contacts/SupportContactForm";
import { prepareSupportContactForm } from "../../internal/support-contacts/prepareSupportContactForm";
import { prepareSupportLimbSeed } from "../locomotion/prepareSupportLimbSeed";

/*
 * Read the held joints and contact datums at the two solved support keys.
 * Parameter body: The unchanged body that owns the anatomical sockets.
 * Parameter socket: The sole socket each floor foot holds through its window; the
 * lower of its heel and ball at the key before when absent.
 * Returns: By the solved departure and arrival postures and the hands and feet
 * present at both keys with their resolved contact targets, the world key frames
 * and the rotation pivot in the end-bone frame.
 */
export function prepareSupportHeldFrames(
  body: IAutoMovieMotionHumanBody,
  socket?: PrepareSupportHeldFramesSocket,
): (
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
) => IPrepareSupportHeldFramesHeldFrames[] {
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  // A held foot's heel and ball sockets, which ride the foot bone itself.
  const leftHeel: SurfacePoint =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      body.surfaces.sockets.heelLeft,
    );
  const leftBall: SurfacePoint =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      body.surfaces.sockets.ballLeft,
    );
  const rightHeel: SurfacePoint =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      body.surfaces.sockets.heelRight,
    );
  const rightBall: SurfacePoint =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      body.surfaces.sockets.ballRight,
    );
  const seed = {
    leftArm: prepareSupportLimbSeed(body, "leftArm"),
    rightArm: prepareSupportLimbSeed(body, "rightArm"),
    leftLeg: prepareSupportLimbSeed(body, "leftLeg"),
    rightLeg: prepareSupportLimbSeed(body, "rightLeg"),
  };
  return (a, b, limbs) => {
    if (limbs.length === 0) return [];
    const holds: readonly IHold[] = limbs.map(
      (held: IPrepareSupportHeldFramesHeld): IHold => {
        const contact: ReturnType<ReturnType<SupportContactForm>> = form(
          held.contact,
        )(held.at);
        return {
          held,
          target:
            contact.bearing !== undefined
              ? undefined
              : prepareDatum(contact.target),
        };
      },
    );
    const requested: readonly AutoMovieHumanoidBone[] = holds.flatMap(
      ({ held, target }: IHold): AutoMovieHumanoidBone[] => [
        held.limb.end,
        held.limb.middle,
        ...(target === undefined ? [] : [target.bone]),
      ],
    );
    const frames: IHumanPoseBones = preparePoseBones(body, requested);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const departed: IAutoMoviePose = resolve(a).pose;
    const arrived: IAutoMoviePose = a === b ? departed : resolve(b).pose;
    const before: IAutoMovieResolvedBones = frames(departed);
    const after: IAutoMovieResolvedBones = a === b ? before : frames(arrived);
    return holds.map(
      ({ held, target }: IHold): IPrepareSupportHeldFramesHeldFrames => {
        const { limb } = held;
        const a0: IAutoMovieResolvedBone = before[limb.endAt]!;
        const b0: IAutoMovieResolvedBone = after[limb.endAt]!;
        const held0: IPrepareSupportHeldFramesHeldFrames = {
          limb,
          elevated: target !== undefined,
          point: [{ ...a0.worldPosition }, { ...b0.worldPosition }],
          rotation: [{ ...a0.worldRotation }, { ...b0.worldRotation }],
          bend: [
            { ...before[limb.middleAt]!.worldPosition },
            { ...after[limb.middleAt]!.worldPosition },
          ],
          reference: [limb.reference(a), limb.reference(b)],
          seed: seed[limb.limb](departed, arrived),
        };
        if (target === undefined && !limb.foot) return held0;

        // Floor feet keep their heel/ball rocker. A raised contact instead uses
        // the same anatomical point as its key, expressed in the end bone.
        let pivot: IAutoMovieVector3;
        if (target !== undefined) pivot = target.world(before);
        else {
          const left: boolean = limb.limb === "leftLeg";
          const heel: IAutoMovieVector3 = (left ? leftHeel : rightHeel)(a0);
          const ball: IAutoMovieVector3 = (left ? leftBall : rightBall)(a0);
          // The socket the foot holds through its whole window, so every
          // interval of the window turns it about the same point.
          const named: ReturnType<PrepareSupportHeldFramesSocket> = socket?.(
            held.contact,
          );
          pivot =
            named === "heel"
              ? heel
              : named === "ball"
                ? ball
                : heel.y <= ball.y
                  ? heel
                  : ball;
        }
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(a0.worldRotation),
          AutoMovieEngineVector3.subtract(pivot, a0.worldPosition),
        );
        return {
          ...held0,
          pivot: {
            local,
            at: [
              { ...pivot },
              target === undefined
                ? AutoMovieEngineVector3.add(
                    b0.worldPosition,
                    AutoMovieEngineQuaternion.rotateVector(
                      b0.worldRotation,
                      local,
                    ),
                  )
                : target.world(after),
            ],
          },
        };
      },
    );
  };
}

type SurfacePoint = ReturnType<
  typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
>;

/*
 * A held limb and the datum of a contact above the floor.
 */
interface IHold {
  held: IPrepareSupportHeldFramesHeld;
  target: IDatum | undefined;
}

/*
 * The anatomical datum the key's support fit constrained: its bone and its
 * world place on posed bones.
 */
interface IDatum {
  bone: AutoMovieHumanoidBone;
  world: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
}

function prepareDatum({
  bone,
  point,
}: IAutoMovieMotionHumanBodyFitTypes.ITarget): IDatum {
  const index: number = AutoMovieEngineBoneIndex[bone];
  return {
    bone,
    world:
      point === undefined
        ? (bones) => ({ ...bones[index]!.worldPosition })
        : (bones) => {
            const pose: IAutoMovieResolvedBone = bones[index]!;
            return AutoMovieEngineVector3.add(
              pose.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(pose.worldRotation, point),
            );
          },
  };
}
