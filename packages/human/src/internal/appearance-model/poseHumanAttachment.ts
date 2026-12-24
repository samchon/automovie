import type {
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanSkinInstanceUpdateResult,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import type { IHumanAttachmentPose } from "./IHumanAttachmentPose";

/**
 * Pose the body and an attachment's bare skinning at each key pose.
 *
 * @param keys Skin and its key poses.
 * @param probe Points skinned like the attachment, without shapes.
 * @param lost Takes every key pose that is refused or samples no shape of its own.
 * @returns One reader per body shape a key samples, by shape name.
 */
export function poseHumanAttachment(
  keys: IHumanAttachmentKeys,
  probe: IAutoMovieMesh,
  lost: string[],
): ReadonlyMap<string, () => IHumanAttachmentPose> {
  const { skin, poses }: IHumanAttachmentKeys = keys;
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(
    {
      ...skin,
      mouthMeshes: [{ bone: "head", name: PROBE, material: PROBE, mesh: probe }],
    },
    undefined,
  );
  const rest: IAutoMovieHumanSkinInstanceSnapshot = instance.snapshot();
  const targets: readonly IAutoMovieMeshMorphTarget[] = skin.bodyMesh.targets ??
    [];
  const sampled: Map<string, () => IHumanAttachmentPose> = new Map();
  for (const pose of poses) {
    if (!take(pose)) {
      lost.push(JSON.stringify(pose));
      continue;
    }
    const weights: readonly (number | undefined)[] = instance.morphWeights();
    const last: number = targets.reduce(
      (
        found: number,
        target: IAutoMovieMeshMorphTarget,
        index: number,
      ): number =>
        (target.driver ?? null) !== null && (weights[index] ?? 0) !== 0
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
    sampled.set(name, (): IHumanAttachmentPose => {
      take(pose);
      const active: readonly (number | undefined)[] = instance.morphWeights();
      return {
        weights: new Map(targets.map((
          target: IAutoMovieMeshMorphTarget, index: number,
        ): [string, number] => [target.name, active[index] ?? 0])),
        body: instance.positions(),
        probe: instance.partPositions(PROBE),
      };
    });
  }
  return sampled;

  /** Whether the body can take a pose, which it then has. */
  function take(pose: IAutoMovieHumanSkinInstancePatch): boolean {
    instance.restore(rest);
    const result: IAutoMovieHumanSkinInstanceUpdateResult = instance.patch(
      pose,
    );
    return result.success;
  }
}

/** Name of the probe among the instance's parts. */
const PROBE: string = "attachment.probe";
