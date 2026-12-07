import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareResolveHumanArmChain } from "../../arm-placement/prepareResolveHumanArmChain";
import { prepareSolveHumanArmShoulder } from "../../arm-placement/prepareSolveHumanArmShoulder";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import { prepareHumanArmTrajectoryDistal } from "../prepareHumanArmTrajectoryDistal";
import type { IHumanArmSwivelChain } from "./IHumanArmSwivelChain";
import type { IHumanArmSwivelKey } from "./IHumanArmSwivelKey";
import type { IHumanArmSwivelKeyFrame } from "./IHumanArmSwivelKeyFrame";
import { prepareHumanArmSwivelChain } from "./prepareHumanArmSwivelChain";

/**
 * Prepare an arm's closed-form two-bone fit by frame. The elbow's flexion
 * follows from the shoulder-to-wrist distance, and the swivel about that line
 * is the arm's one remaining freedom (Tolani, Goswami and Badler 2000, section
 * 3.2; ozz-animation `IKTwoBoneJob`, its pole and twist). A pose's swivel is
 * read on its branch's half-angle harmonic, the same reading the contact
 * circle starts its search from.
 * Parameter c: The action's geometry and physical bounds.
 * Parameter a: The arm's index in trajectory order.
 * Returns: The fit at a frame.
 */
export function prepareHumanArmSwivelKey(
  c: IHumanArmTrajectoryModelContext,
  a: number,
): (k: number) => IHumanArmSwivelKeyFrame {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const swivel: IHumanArmSwivelChain = prepareHumanArmSwivelChain(setup);
  // The wrist's chain: its end is the hand's origin in the forearm's frame.
  const chain: ReturnType<IHumanArmSwivelChain["chain"]> = swivel.chain(
    setup.rest.hand.translation,
  );
  const resolving: ReturnType<typeof prepareResolveHumanArmChain> =
    prepareResolveHumanArmChain(setup);
  const shoulderOf: ReturnType<typeof prepareSolveHumanArmShoulder> =
    prepareSolveHumanArmShoulder(setup);
  const decode: ReturnType<typeof prepareDecodeHumanArm> =
    prepareDecodeHumanArm(setup);
  const encode: ReturnType<typeof prepareEncodeHumanArm> =
    prepareEncodeHumanArm(setup);
  const distal: ReturnType<typeof prepareHumanArmTrajectoryDistal> =
    prepareHumanArmTrajectoryDistal(setup);
  const ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged> =
    humanArmTrajectoryModelPrepareRanged(c, a);
  const rad: number = Math.PI / 180;
  // A hinge root reaches the wrist within the model's own tolerance, metres.
  const reach: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return (k: number): IHumanArmSwivelKeyFrame => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const resolve: ReturnType<typeof resolving> = resolving(frame);
    const turn: IAutoMovieQuaternion = frame.parent.rotation;
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(turn);
    const upperRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(turn, setup.rest.upper.rotation);
    function target(
      shoulder: IAutoMovieVector3,
      wrist: IAutoMovieVector3,
    ): IAutoMovieHingedArmSwivel.IPreparedTarget {
      return chain({
        worldPosition: shoulder,
        worldRotation: upperRotation,
      }).target(wrist, swivel.range);
    }
    return {
      read: (q: readonly number[]): IHumanArmSwivelKey | undefined => {
        const placed: ReturnType<typeof resolve> = resolve(q);
        const harmonic: IAutoMovieHingedArmSwivel.IHarmonic | undefined =
          target(placed.shoulder, placed.wrist).harmonic?.(
            swivel.rigAngle(q[3]!)! * rad,
          );
        if (harmonic === undefined) return undefined;
        const upper: IAutoMovieQuaternion = shoulderOf(q);
        return {
          wrist: AutoMovieEngineQuaternion.rotateVector(
            back,
            AutoMovieEngineVector3.subtract(placed.wrist, frame.parent.position),
          ),
          hand: AutoMovieEngineQuaternion.multiply(back, placed.hand),
          swivel:
            (2 *
              Math.atan2(
                AutoMovieEngineQuaternion.dot(upper, harmonic.sine),
                AutoMovieEngineQuaternion.dot(upper, harmonic.cosine),
              )) /
            rad,
          flexion: q[3]!,
        };
      },
      place: (
        key: IHumanArmSwivelKey,
        reference: readonly number[],
      ): number[] | undefined => {
        const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          frame.parent.position,
          AutoMovieEngineQuaternion.rotateVector(turn, key.wrist),
        );
        const aimed: IAutoMovieHingedArmSwivel.IPreparedTarget = target(
          resolve(reference).shoulder,
          wrist,
        );
        let theta: number | undefined;
        let angle: number = 0;
        let least: number = Infinity;
        for (const stop of aimed.branches() ?? []) {
          if (stop.shortfall > reach) continue;
          const clinical: number = (stop.theta / rad) * swivel.sign + swivel.neutral;
          const gap: number = Math.abs(clinical - key.flexion);
          if (gap < least) {
            least = gap;
            theta = stop.theta;
            angle = clinical;
          }
        }
        if (theta === undefined) return undefined;
        const harmonic: IAutoMovieHingedArmSwivel.IHarmonic | undefined =
          aimed.harmonic?.(theta);
        if (harmonic === undefined) return undefined;
        const arm: IAutoMovieMotionHumanArmClearance.IArm = decode(
          reference,
          harmonic.pose()(key.swivel).upper,
        );
        const q: number[] = ranged(
          encode({ ...arm, lower: [angle, arm.lower[1], arm.lower[2]] }),
        );
        return distal(
          resolve.proximal(q).upper,
          AutoMovieEngineQuaternion.multiply(turn, key.hand),
          q,
        );
      },
    };
  };
}
