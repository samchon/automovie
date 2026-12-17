import {
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { IPrepareSupportHeldFramesHeldFrames } from "../locomotion/IPrepareSupportHeldFramesHeldFrames";
import type { PrepareSupportHeldFramesSocket } from "../locomotion/PrepareSupportHeldFramesSocket";
import { prepareSupportLimbSeed } from "../locomotion/prepareSupportLimbSeed";
import type { SupportContactForm } from "../support-contacts/SupportContactForm";
import { prepareSupportContactForm } from "../support-contacts/prepareSupportContactForm";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import type { IHold } from "./prepare-support-held-frames/IHold";
import type { SurfacePoint } from "./prepare-support-held-frames/SurfacePoint";
import { prepareHold } from "./prepare-support-held-frames/prepareHold";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
 * Read the held joints and contact datums at the two solved support keys.
 * Parameter body: The unchanged body that owns the anatomical sockets.
 * Parameter socket: The sole socket each floor foot holds through its window; the
 * lower of its heel and ball at the key before when absent.
 * Parameter demand: Chains actually held across one or more intervals.
 * Returns: By the solved departure and arrival postures and the hands and feet
 * present at both keys with their resolved contact targets, the world key frames
 * and the rotation pivot in the end-bone frame.
 */
export function prepareSupportHeldFrames(
  body: IAutoMovieMotionHumanBody,
  socket?: PrepareSupportHeldFramesSocket,
  demand?: ReadonlySet<AutoMovieHumanLimb>,
): (
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
) => IPrepareSupportHeldFramesHeldFrames[] {
  if (demand?.size === 0)
    return (): IPrepareSupportHeldFramesHeldFrames[] => [];
  const form: SupportContactForm = prepareSupportContactForm(body, false);
  const hold: ReturnType<typeof prepareHold> = prepareHold(form);
  // A held foot's heel and ball sockets, which ride the foot bone itself.
  const seed: Partial<Record<AutoMovieHumanLimb, ReturnType<typeof prepareSupportLimbSeed>>> = {};
  const feet: Partial<Record<AutoMovieHumanLimb, { heel: SurfacePoint; ball: SurfacePoint }>> = {};
  for (
    const limb of
    demand ??
    (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
  ) {
    seed[limb] = prepareSupportLimbSeed(body, limb);
    if (limb !== "leftLeg" && limb !== "rightLeg") continue;
    const left: boolean = limb === "leftLeg";
    feet[limb] = {
      heel: AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        left ? body.surfaces.sockets.heelLeft : body.surfaces.sockets.heelRight,
      ),
      ball: AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        left ? body.surfaces.sockets.ballLeft : body.surfaces.sockets.ballRight,
      ),
    };
  }
  type Readers = {
    frames: IHumanPoseBones;
    resolve: ReturnType<typeof prepareResolveHumanPosture>;
  };
  const demands: Map<string, Readers> = new Map();
  return (a, b, limbs) => {
    if (limbs.length === 0) return [];
    const holds: readonly IHold[] = limbs.map(hold);
    const requested: readonly AutoMovieHumanoidBone[] = holds.flatMap(
      ({ held, target }: IHold): AutoMovieHumanoidBone[] => [
        held.limb.end,
        held.limb.middle,
        ...(target === undefined ? [] : [target.bone]),
      ],
    );
    // A retained foot can switch from the floor to its toe socket. Keep
    // the complete ordered bone demand, never the measured poses.
    const key: string = requested.join(",");
    let readers: Readers | undefined = demands.get(key);
    if (readers === undefined) {
      readers = {
        frames: preparePoseBones(body, requested),
        resolve: prepareResolveHumanPosture(body, requested),
      };
      demands.set(key, readers);
    }
    const { frames, resolve }: Readers = readers;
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
          seed: seed[limb.limb]!(departed, arrived),
        };
        if (target === undefined && !limb.foot) return held0;

        // Floor feet keep their heel/ball rocker. A raised contact instead uses
        // the same anatomical point as its key, expressed in the end bone.
        let pivot: IAutoMovieVector3;
        if (target !== undefined) pivot = target.world(before);
        else {
          // The socket the foot holds through its whole window, so every
          // interval of the window turns it about the same point.
          const named: ReturnType<PrepareSupportHeldFramesSocket> = socket?.(
            held.contact,
          );
          pivot =
            named === "heel"
              ? feet[limb.limb]!.heel(a0)
              : named === "ball"
                ? feet[limb.limb]!.ball(a0)
                : lowerSocket();
          function lowerSocket(): IAutoMovieVector3 {
            const heel: IAutoMovieVector3 = feet[limb.limb]!.heel(a0);
            const ball: IAutoMovieVector3 = feet[limb.limb]!.ball(a0);
            return heel.y <= ball.y ? heel : ball;
          }
        }
        const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(a0.worldRotation),
          AutoMovieCoreVector3.subtract(pivot, a0.worldPosition),
        );
        return {
          ...held0,
          pivot: {
            local,
            at: [
              { ...pivot },
              target === undefined
                ? AutoMovieCoreVector3.add(
                    b0.worldPosition,
                    AutoMovieCoreQuaternion.rotateVector(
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
