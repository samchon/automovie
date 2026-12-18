import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanNaturalBend } from "../../body-kinematics/prepareHumanNaturalBend";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { TOLERANCE } from "../../limb-chain-placement/refine-human-limb-socket-contact/TOLERANCE";
import { prepareReadPosedLimb } from "../../prepared-track-sampling/prepareReadPosedLimb";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import type { IWarpSample } from "./IWarpSample";

/**
 * Prepare the limb key that carries a warped hand or foot to its place.
 *
 * The end joint moves by the warp's shift and keeps its authored rotation. An
 * arm's elbow turns to its natural side and a leg's knee moves along. A limb
 * the warp does not move keeps the posture beneath.
 *
 * Where the limb's range cannot keep that rotation, the effector's point is
 * the goal's contact and stays in place. `prepareFitHumanLimbContact` holds it
 * by Anderson acceleration (Walker and Ni 2011, SIAM J. Numer. Anal. 49:1715,
 * eq. 2.1) to `TOLERANCE`, which also bounds the shift that moves nothing.
 *
 * @param context The performer.
 * @param limb The warped limb and its side.
 * @param lever The effector's point in the hand's or foot's own frame.
 * @param path The operand's address, for the findings.
 * @returns A reader of the key at a second, from the body beneath, the shift,
 *   how near the effector must come, metres, and whether the curve rests there.
 *   A limb that cannot follow returns a `reach` finding with the miss.
 */
export function prepareWarpLimbKey(
  context: IAutoMovieMotionHumanActionContext,
  limb: { name: AutoMovieHumanLimb; side: AutoMovieHumanSide; arm: boolean },
  lever: IAutoMovieVector3,
  path: string,
): (
  time: number,
  sample: IWarpSample,
  shift: IAutoMovieVector3,
  tolerance: number,
  type: "stop" | "pass",
) => IAutoMovieResult<IHumanLimbKey, IAutoMovieMotionError, null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { chain, parent } = body.chains[limb.name]!;
  const end: number = AutoMovieCoreBoneIndex[chain.effector];
  const middle: number = AutoMovieCoreBoneIndex[chain.lower];
  const hang: number = AutoMovieCoreBoneIndex[parent!];
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    limb.name,
  );
  const placed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    chain.effector,
  ]);
  const read: ReturnType<typeof prepareReadPosedLimb> = prepareReadPosedLimb(
    body,
    limb.name,
  );
  const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
    limb.arm
      ? prepareHumanNaturalBend(context, limb.side)
      : (): null => null;

  return (
    time: number,
    { pose, bones, point, frame }: IWarpSample,
    shift: IAutoMovieVector3,
    tolerance: number,
    type: "stop" | "pass",
  ): IAutoMovieResult<IHumanLimbKey, IAutoMovieMotionError, null> => {
    const origin: IAutoMovieResolvedBone = bones[end]!;
    const still: IAutoMovieVector3 = bones[middle]!.worldPosition;
    function key(
      bend: IAutoMovieVector3,
      wrist: IAutoMovieRigidTransform,
      swivel: number,
      twist: number | undefined,
    ): IHumanLimbKey {
      const local: IAutoMovieRigidTransform = frame === undefined
        ? wrist
        : AutoMovieCoreRigidTransform.prepareRelative(frame.transform)(wrist);
      return {
        type,
        time,
        pose,
        goal: {
          point: local.position,
          rotation: local.rotation,
          bend: frame === undefined
            ? bend
            : AutoMovieCoreRigidTransform.prepareLocalPoint(frame.transform)(
                bend,
              ),
        },
        fitted: {
          swivel,
          ...(twist === undefined ? {} : { twist }),
          wrist: local,
        },
        ...(frame === undefined ? {} : { frame: frame.transform }),
      };
    }
    if (AutoMovieCoreVector3.length(shift) <= TOLERANCE) {
      const joint: IAutoMovieResolvedBone = bones[hang]!;
      const held: ReturnType<typeof read> = read(
        { position: joint.worldPosition, rotation: joint.worldRotation },
        pose,
      );
      return {
        success: true,
        value: key(
          still,
          { position: held.position, rotation: held.rotation },
          (held.swivel * 180) / Math.PI,
          (held.twist * 180) / Math.PI,
        ),
      };
    }

    const desired: IAutoMovieVector3 = AutoMovieCoreVector3.add(point, shift);
    const wrist: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      origin.worldPosition,
      shift,
    );
    const bend: IAutoMovieVector3 =
      natural(wrist) ?? AutoMovieCoreVector3.add(still, shift);
    context.work?.({
      kind: "fit",
      operation: "fitHumanLimb",
      command: "warpEffector",
    });
    const fitted: ReturnType<typeof fit> = fit(
      pose,
      { point: wrist, bend, rotation: origin.worldRotation, contact: lever },
      [],
      undefined,
      undefined,
      context.offset + time,
    );
    if (!fitted.success) return fitted;
    const { seed, pose: closed }: typeof fitted.value = fitted.value;
    const hand: IAutoMovieResolvedBone = placed(closed)[end]!;
    const missed: number = AutoMovieCoreVector3.distance(
      desired,
      AutoMovieCoreVector3.add(
        hand.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(hand.worldRotation, lever),
      ),
    );
    if (seed !== null && missed <= tolerance)
      return withContactWarnings({
        success: true,
        value: key(
          bend,
          { position: hand.worldPosition, rotation: hand.worldRotation },
          seed.swivel,
          seed.twist,
        ),
      }, fitted);
    return withContactWarnings(refuseHumanMotion({
      kind: "reach",
      performer: context.subject,
      axis: `${path}.props.target`,
      value: missed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: AutoMovieCoreFilmTolerance.REFINEMENT,
        unit: "m",
      },
      reason: `the ${chain.effector} misses its warped path by ${missed} m at ${time} s`,
      fix: "warp to a target the limb can reach with its hand or foot turned as authored",
    }, context.offset + time, desired), fitted);
  };
}
