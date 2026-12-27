import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { identifyHumanBodyRows } from "../skin-rig/identifyHumanBodyRows";
import type { IHumanAttachment } from "./IHumanAttachment";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import type { IHumanAttachmentPose } from "./IHumanAttachmentPose";

/**
 * Pose the attachment's source rows and its bare skinning at each key pose.
 *
 * @param keys Key poses of the skin and all the rows read by the attachment.
 * @param probe Points skinned like the attachment, without shapes.
 * @returns One reader per body shape a key samples, by shape name.
 */
export function poseHumanAttachment(
  { skin, sampled, vertices }:
    & Pick<IHumanAttachmentKeys, "skin" | "sampled">
    & Pick<IHumanAttachment, "vertices">,
  probe: IAutoMovieMesh,
): ReadonlyMap<string, () => IHumanAttachmentPose> {
  const targets: readonly IAutoMovieMeshMorphTarget[] = skin.bodyMesh.targets ??
    [];
  let draw: IRowReader | undefined;
  return new Map([...sampled].map((
    [name, { bones, weights }],
  ): [string, () => IHumanAttachmentPose] => [
    name,
    (): IHumanAttachmentPose => ({
      weights: new Map(targets.map((
        target: IAutoMovieMeshMorphTarget,
        i: number,
      ): [string, number] =>
        [target.name, weights[i]!])),
      ...(draw ??= prepareRows())(bones, weights),
    }),
  ]));

  function prepareRows(): IRowReader {
    const read: ReadonlySet<number> = new Set(Array.from(vertices));
    const rows: Int32Array = Int32Array.from(read).sort();
    const body: IAutoMovieMesh = skin.bodyMesh;
    // A fold can only displace its published rows. If one row is needed,
    // keep the full fold and its neighbours for the original fairing.
    const folded: boolean = body.skin!.correctives?.moved.some((
      vertex: number,
    ): boolean => read.has(vertex)) ??
      false;
    const poseBody: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> =
      AutoMovieGeometrySkinning.prepareSkinMeshInto(
        folded ? identifyHumanBodyRows(body) : pickRows(body, rows),
        skin.restBones,
      );
    const poseProbe: typeof poseBody = AutoMovieGeometrySkinning.prepareSkinMeshInto(
      probe,
      skin.restBones,
    );
    const placed: Float64Array = new Float64Array(body.positions.length);
    const picked: Float64Array = new Float64Array(folded ? 0 : 3 * rows.length);
    const frame: Float64Array = new Float64Array(probe.positions.length);
    return (
      bones: readonly IAutoMovieResolvedBone[],
      weights: readonly number[],
    ): ReturnType<IRowReader> => {
      if (folded) poseBody(bones, placed, weights, rows);
      else {
        poseBody(bones, picked, weights);
        for (let row: number = 0; row < rows.length; ++row)
          for (let k: number = 0; k < 3; ++k)
            placed[3 * rows[row]! +
            k] = picked[3 * row +
            k]!;
      }
      return { body: placed, probe: poseProbe(bones, frame) };
    };
  }
}

type IRowReader = (
  bones: readonly IAutoMovieResolvedBone[], weights: readonly number[],
) => Pick<IHumanAttachmentPose, "body" | "probe">;

/** The ascending rows of a skinned body as a mesh of their own, with every shape in its place and no folds. */
function pickRows(body: IAutoMovieMesh, rows: Int32Array): IAutoMovieMesh {
  const { correctives: _folds, ...skin } = body.skin!;
  const stride: number = skin.influences ?? 4;
  const places: Int32Array = new Int32Array(body.positions.length / 3).fill(-1);
  rows.forEach((vertex: number, row: number): void => {
    places[vertex] = row;
  });
  function pick(values: ArrayLike<number>, size: number): number[] {
    const picked: number[] = [];
    for (const vertex of rows)
      for (let k: number = size *
        vertex; k < size * (vertex +
        1); ++k)
        picked.push(values[k]!);
    return picked;
  }
  return {
    positions: pick(body.positions, 3),
    normals: null,
    uvs: null,
    indices: null,
    skin: {
      ...skin,
      boneIndices: pick(skin.boneIndices, stride),
      weights: pick(skin.weights, stride),
    },
    targets: (body.targets ?? []).map(
      (
        { name, indices, positions }: IAutoMovieMeshMorphTarget,
      ): IAutoMovieMeshMorphTarget => {
        if (!indices)
          return { name, indices: null, positions: pick(positions, 3), normals: null };
        const moved: number[] = [];
        const deltas: number[] = [];
        for (let at: number = 0; at < indices.length; ++at) {
          const row: number = places[indices[at]!]!;
          if (row < 0) continue;
          moved.push(row);
          deltas.push(
            positions[3 * at]!,
            positions[3 * at + 1]!,
            positions[3 * at + 2]!,
          );
        }
        return { name, indices: moved, positions: deltas, normals: null };
      },
    ),
  };
}
