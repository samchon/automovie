import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import type { IHumanAttachmentPose } from "./IHumanAttachmentPose";

type IRowReader = (
  bones: readonly IAutoMovieResolvedBone[], weights: readonly number[],
) => Pick<IHumanAttachmentPose, "body" | "probe">;

/**
 * Pose the attachment's source rows and its bare skinning at each key pose.
 *
 * @param keys Skin, its key poses and all the rows read by the attachment.
 * @param probe Points skinned like the attachment, without shapes.
 * @param lost Takes every key pose that is refused or samples no shape of its own.
 * @returns One reader per body shape a key samples, by shape name.
 */
export function poseHumanAttachment(
  keys: IHumanAttachmentKeys & Pick<IHumanAttachment, "vertices">,
  probe: IAutoMovieMesh,
  lost: string[],
): ReadonlyMap<string, () => IHumanAttachmentPose> {
  const { skin, poses }: IHumanAttachmentKeys = keys;
  const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance(skin, undefined);
  let draw: IRowReader | undefined;
  const targets: readonly IAutoMovieMeshMorphTarget[] = skin.bodyMesh.targets ??
    [];
  const sampled: Map<string, () => IHumanAttachmentPose> = new Map();
  for (const pose of poses) {
    if (!instance.applyPose({ root: pose.root ?? null, values: pose.values ?? [] }).success) {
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
    const bones: readonly IAutoMovieResolvedBone[] = instance.resolvedBones();
    sampled.set(name, (): IHumanAttachmentPose => ({
      weights: new Map(targets.map((target: IAutoMovieMeshMorphTarget, i: number): [string, number] =>
        [target.name, weights[i]!])),
      ...(draw ??= prepareRows())(bones, weights),
    }));
  }
  instance.dispose();
  return sampled;

  function prepareRows(): IRowReader {
    const subset: Int32Array = Int32Array.from(keys.vertices);
    const body: IAutoMovieMesh = skin.bodyMesh;
    const { correctives, ...binding } = body.skin!;
    // A fold can only displace its published rows. If one row is needed,
    // keep the full fold and its neighbours for the original fairing.
    const read: ReadonlySet<number> = new Set(subset);
    const mesh: IAutoMovieMesh = correctives && !correctives.moved.some((vertex: number): boolean => read.has(vertex))
      ? { ...body, skin: binding }
      : body;
    const poseBody: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(mesh, skin.restBones);
    const poseProbe: typeof poseBody = AutoMovieGeometrySkinning.prepareSkinMeshInto(probe, skin.restBones);
    const rows: Float64Array = new Float64Array(body.positions.length);
    const frame: Float64Array = new Float64Array(probe.positions.length);
    return (bones: readonly IAutoMovieResolvedBone[], weights: readonly number[]): Pick<IHumanAttachmentPose, "body" | "probe"> => ({
      body: poseBody(bones, rows, weights, subset),
      probe: poseProbe(bones, frame),
    });
  }
}
