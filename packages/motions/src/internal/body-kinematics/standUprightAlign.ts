import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStandUpright,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_BONES_HEAD } from "./HUMAN_BONES_HEAD";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";
import { STAND_UPRIGHT_BASE } from "../locomotion/STAND_UPRIGHT_BASE";
import { STAND_UPRIGHT_COLUMN } from "../locomotion/STAND_UPRIGHT_COLUMN";
import { STAND_UPRIGHT_EARLY_HIP_AHEAD } from "../locomotion/STAND_UPRIGHT_EARLY_HIP_AHEAD";
import { STAND_UPRIGHT_HEAD_RANGE } from "../locomotion/STAND_UPRIGHT_HEAD_RANGE";
import { STAND_UPRIGHT_NECK } from "../locomotion/STAND_UPRIGHT_NECK";
import { STAND_UPRIGHT_TRUNK } from "../locomotion/STAND_UPRIGHT_TRUNK";
import { WALK_ROOT_REFERENCE_HIP } from "../locomotion/WALK_ROOT_REFERENCE_HIP";
import { middle } from "./stand-upright-align/middle";
import { bisect } from "./stand-upright-align/bisect";
import { ear } from "./stand-upright-align/ear";
import { minimum } from "./stand-upright-align/minimum";

/**
 * Solve a body's alignment: the plumb-line trunk and neck, the level head,
 * then the lean. The body's record reads it once, on its first use
 * (`IAutoMovieMotionHumanBody.upright`).
 * Parameter body: The body.
 * Returns: Its alignment.
 */
export function standUprightAlign(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanStandUpright.IAlignment {
  const readHead: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_HEAD);
  const readColumn: IHumanPoseBones = preparePoseBones(
    body,
    STAND_UPRIGHT_COLUMN,
  );
  function bent(
    bone: AutoMovieHumanoidBone,
    flexion: number,
  ): IAutoMovieJointPose {
    return { bone, flexion, abduction: 0, twist: 0 };
  }
  function pose(joints: IAutoMovieJointPose[]): IAutoMoviePose {
    return { skeleton: body.skeleton.id, root: null, joints };
  }
  function column(
    trunk: number,
    neck: number,
  ): IAutoMovieJointPose[] {
    return [bent("spine", trunk), bent("chest", trunk), bent("neck", neck)];
  }
  const base: IAutoMovieResolvedBones = preparePoseBones(
    body,
    STAND_UPRIGHT_BASE,
  )(pose([]));
  const hips: number = middle(
    base[AutoMovieEngineBoneIndex.leftUpperLeg]!,
    base[AutoMovieEngineBoneIndex.rightUpperLeg]!,
  );
  const ankles: number = middle(
    base[AutoMovieEngineBoneIndex.leftFoot]!,
    base[AutoMovieEngineBoneIndex.rightFoot]!,
  );
  // For a trunk flexion, the neck flexion within the comfortable cervical
  // range that brings the ear closest over the hips, and the squared
  // distances of the shoulders and the ear from the hips' vertical.
  function neckOf(f: number): number {
    return bisect((n: number): number => {
      return ear(readHead(pose(column(f, n)))) - hips;
    }, STAND_UPRIGHT_NECK);
  }
  function fit(f: number): number {
    const n: number = neckOf(f);
    const map: IAutoMovieResolvedBones = readColumn(pose(column(f, n)));
    const s: number =
      middle(
        map[AutoMovieEngineBoneIndex.leftUpperArm]!,
        map[AutoMovieEngineBoneIndex.rightUpperArm]!,
      ) - hips;
    const e: number = ear(map) - hips;
    return s * s + e * e;
  }
  const trunk: number = minimum(fit, -STAND_UPRIGHT_TRUNK, STAND_UPRIGHT_TRUNK);
  const neck: number = neckOf(trunk);
  const head: number = bisect(
    (h: number): number =>
      AutoMovieEngineQuaternion.rotateVector(
        readHead(pose([...column(trunk, neck), bent("head", h)]))[
          AutoMovieEngineBoneIndex.head
        ]!.worldRotation,
        { x: 0, y: 0, z: 1 },
      ).y,
    STAND_UPRIGHT_HEAD_RANGE,
  );
  const joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = {
    spine: [trunk, 0, 0],
    chest: [trunk, 0, 0],
    neck: [neck, 0, 0],
    head: [head, 0, 0],
  };
  // Translating the pelvis by this difference places the measured hip
  // midpoint over planted ankles regardless of the rig's neutral offset.
  const ahead: number =
    STAND_UPRIGHT_EARLY_HIP_AHEAD *
    (body.measure.hipHeight / WALK_ROOT_REFERENCE_HIP);
  return { joints, lean: ahead - (hips - ankles) };
}
