import type {
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";

/**
 * Read the joints and the shape weights of a skin at its key poses.
 *
 * @param instance Instance of the skin, which is left in the last pose.
 * @param poses Key poses as changes from rest. At each one the last driven body
 *   shape with any weight has its full weight.
 */
export function sampleHumanKeyPoses(
  instance: IAutoMovieHumanSkinInstance,
  poses: readonly IAutoMovieHumanSkinInstancePatch[],
): IHumanAttachmentKeys {
  const targets: readonly IAutoMovieMeshMorphTarget[] = instance.prepared.bodyMesh.targets ??
    [];
  const sampled: Map<string, {
    readonly bones: readonly IAutoMovieResolvedBone[];
    readonly weights: readonly number[];
  }> = new Map();
  const lost: string[] = [];
  for (const pose of poses) {
    if (
      !instance.applyPose({
        root: pose.root ?? null,
        values: pose.values ?? [],
      }).success
    ) {
      lost.push(JSON.stringify(pose));
      continue;
    }
    const weights: readonly number[] = instance.morphWeights();
    const last: number = targets.reduce(
      (
        found: number,
        target: IAutoMovieMeshMorphTarget,
        index: number,
      ): number =>
        target.weight !== undefined && weights[index] !== 0
          ? index
          : found,
      -1,
    );
    const name: string | undefined = targets[last]?.name;
    // Angles summed in degrees can miss a curve's knot by rounding.
    if (
      name === undefined ||
      sampled.has(name) ||
      Math.abs(weights[last]! - 1) > 1e-9
    ) {
      lost.push(JSON.stringify(pose));
      continue;
    }
    sampled.set(name, { bones: instance.resolvedBones(), weights });
  }
  return { skin: instance.prepared, sampled, lost };
}
