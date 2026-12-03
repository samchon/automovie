import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportLimbSeed } from "./prepareSupportLimbSeed";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type {
  ISupportContactPlaced,
  SupportContactForm,
} from "./supportContact";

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

/*
 * The retained contact selection and the solved frames used by support
 * playback.
 */

/*
 * The sole socket a floor foot holds through its window, by its contact; none
 * for a contact that holds none.
 */
export type PrepareSupportHeldFramesSocket = (
  contact: ISupportContactPlaced,
) => "heel" | "ball" | undefined;

/*
 * A limb a support can hold by its hand or foot and the bones defining its fit.
 */
export interface IPrepareSupportHeldFramesLimb {
  /*
   * The limb goal's name.
   */
  limb: AutoMovieHumanLimb;

  /*
   * Whether it is a leg.
   */
  foot: boolean;

  /*
   * The wrist's or ankle's bone.
   */
  end: AutoMovieHumanoidBone;

  /*
   * That bone's index.
   */
  endAt: number;

  /*
   * The elbow's or knee's bone.
   */
  middle: AutoMovieHumanoidBone;

  /*
   * That bone's index.
   */
  middleAt: number;

  /*
   * The limb's upper and lower bone angles in a key posture, degrees.
   */
  reference: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbReference;

  /*
   * A posture's limbs with the limb's goal.
   */
  written: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

/*
 * A limb retained between two support keys.
 */
export interface IPrepareSupportHeldFramesHeld {
  /*
   * The limb.
   */
  limb: IPrepareSupportHeldFramesLimb;

  /*
   * The shared contact supplying the end-effector datum.
   */
  contact: ISupportContactPlaced;

  /*
   * The contact's place, world metres; null for an unnamed floor place.
   */
  at: IAutoMovieVector3 | null;
}

const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The limbs a support can hold, by `ISupportContactPlaced.limb`.
 */
export const PREPARE_SUPPORT_HELD_FRAMES_LIMBS: readonly IPrepareSupportHeldFramesLimb[] =
  [
    {
      limb: "leftLeg",
      foot: true,
      end: "leftFoot",
      endAt: AutoMovieEngineBoneIndex.leftFoot,
      middle: "leftLowerLeg",
      middleAt: AutoMovieEngineBoneIndex.leftLowerLeg,
      reference: ({ joints }) => ({
        upper: joints.leftUpperLeg ?? ZERO,
        lower: joints.leftLowerLeg ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
    },
    {
      limb: "rightLeg",
      foot: true,
      end: "rightFoot",
      endAt: AutoMovieEngineBoneIndex.rightFoot,
      middle: "rightLowerLeg",
      middleAt: AutoMovieEngineBoneIndex.rightLowerLeg,
      reference: ({ joints }) => ({
        upper: joints.rightUpperLeg ?? ZERO,
        lower: joints.rightLowerLeg ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
    },
    {
      limb: "leftArm",
      foot: false,
      end: "leftHand",
      endAt: AutoMovieEngineBoneIndex.leftHand,
      middle: "leftLowerArm",
      middleAt: AutoMovieEngineBoneIndex.leftLowerArm,
      reference: ({ joints }) => ({
        upper: joints.leftUpperArm ?? ZERO,
        lower: joints.leftLowerArm ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, leftArm: goal }),
    },
    {
      limb: "rightArm",
      foot: false,
      end: "rightHand",
      endAt: AutoMovieEngineBoneIndex.rightHand,
      middle: "rightLowerArm",
      middleAt: AutoMovieEngineBoneIndex.rightLowerArm,
      reference: ({ joints }) => ({
        upper: joints.rightUpperArm ?? ZERO,
        lower: joints.rightLowerArm ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
    },
  ];

/*
 * The solved frames and held datum for one limb at both support keys.
 */
export interface IPrepareSupportHeldFramesHeldFrames {
  /*
   * The limb.
   */
  limb: IPrepareSupportHeldFramesLimb;

  /*
   * This limb bears on a fitted above-floor contact.
   */
  elevated: boolean;

  /*
   * The end joint's position at the key before, then after.
   */
  point: readonly [IAutoMovieVector3, IAutoMovieVector3];

  /*
   * The end joint's rotation at the key before, then after.
   */
  rotation: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion];

  /*
   * The middle joint's position at the key before, then after, the bend's
   * pole.
   */
  bend: readonly [IAutoMovieVector3, IAutoMovieVector3];

  /*
   * The limb's own upper and lower bone angles at the key before, then after:
   * the configuration the analytic fit keeps where the end and the pole leave
   * one free (the upper bone's twist), so the fitted limb is each key's own
   * at its ends.
   */
  reference: readonly [
    IAutoMovieHumanLimbReference,
    IAutoMovieHumanLimbReference,
  ];

  /*
   * The held anatomical point in the wrist or ankle frame and its world place
   * at both keys.
   */
  pivot?: IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot;

  /*
   * The limb's swivel and bend branch at a ratio of the interval, from the
   * key before's to the key after's (`supportLimbSeed`); none for a limb
   * either key does not place on a hinged chain.
   */
  seed: ((ratio: number) => IAutoMovieSwivelSeed) | undefined;
}

export interface IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot {
  /*
   * The offset in the end bone's frame, metres.
   */
  local: IAutoMovieVector3;

  /*
   * The socket's world place at the key before, then after.
   */
  at: readonly [IAutoMovieVector3, IAutoMovieVector3];
}
