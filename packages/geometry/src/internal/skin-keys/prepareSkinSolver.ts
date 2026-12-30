import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import { prepareSkinOffsets } from "../skinning/prepareSkinOffsets";
import type { ISkinRequest } from "./ISkinRequest";
import type { ISkinSolver } from "./ISkinSolver";
import type { ISkinSource } from "./ISkinSource";
import type { ISolvedSkin } from "./ISolvedSkin";
import { SKIN_TURN_STEPS } from "./SKIN_TURN_STEPS";
import { prepareRestingLinks } from "./prepareRestingLinks";

const NO_VERTICES: Int32Array = new Int32Array(0);
const NO_TURNS: Float32Array = new Float32Array(0);
const NO_SHIFTS: Float64Array = new Float64Array(0);

/**
 * Prepare the solver of the surfaces of one skin.
 *
 * It takes a pose to what is drawn there: the displacements of the correctives, then the contact
 * and the strain that start from them. Each is prepared at the first pose that needs it.
 *
 * Where the links that the skin names stand to each other as at rest and every target rests,
 * the skin keeps its shape and nothing is asked. Its blend is one rigid motion there. Then no edge
 * differs from its rest, so the strain finds nothing to fit, no fold sets in, and the contact
 * holds what already touches at rest.
 */
export function prepareSkinSolver(
  { mesh, rest, reach, index, smooth }: ISkinSource,
): ISkinSolver {
  const correctives: IAutoMovieMeshSkinCorrectives | undefined = mesh.skin?.correctives;
  const size: number = mesh.positions.length;
  const isResting = prepareRestingLinks(rest, [
    ...(mesh.skin?.joints ?? []),
    ...(mesh.contact?.carriers ?? []),
    ...(correctives?.folds ?? []).flatMap(({ swings }) => swings.flatMap((
      { bone, parent },
    ) => [bone, parent])),
  ]);
  const presses: boolean = mesh.contact !== undefined ||
    mesh.skin?.strain !== undefined;
  let correct: ReturnType<typeof prepareSkinOffsets> | undefined;
  let press: AutoMovieGeometryImplicitSkinning.IProjectMeshContact | undefined;
  /** Where the strain writes what it adds to the normals. */
  let strain: Float64Array | undefined;
  let zero: Float64Array | undefined;
  let shade: ReturnType<typeof prepareSkinNormals> | undefined;
  /** One vector per vertex of the mesh, in the layout that `shade` reads. */
  let spread: Float64Array | undefined;
  let added: Float64Array | undefined;
  const flat: Float32Array = new Float32Array(3 * reach.length);
  const still: ISolvedSkin = {
    corrected: flat,
    unit: 0,
    shading: flat,
    offsets: null,
    vertices: NO_VERTICES,
    shifts: NO_SHIFTS,
    shaded: NO_VERTICES,
    turns: NO_TURNS,
    regions: 0,
  };
  return { solve, light };

  function solve({ bones, driven, resolved }: ISkinRequest): ISolvedSkin {
    const resting: boolean = isResting(bones);
    if (resting && resolved.every((weight) => weight === 0)) return still;
    const offsets: Float64Array | undefined =
      correctives === undefined || resting
        ? undefined
        : (correct ??= prepareSkinOffsets(mesh, rest))(bones);
    if (presses)
      press ??=
        prepareMeshContact(mesh, rest, index && { index }).instantiate();
    if (mesh.skin?.strain !== undefined) strain ??= new Float64Array(size);
    // A resting link can have active morphs. Its known zero correction
    // must not trigger another fold preparation inside the projector.
    const supplied = press && resting && correctives
      ? (zero ??= new Float64Array(size))
      : offsets;
    const pressed = press?.(bones, driven, strain, () => resolved, supplied);
    const shaded: Int32Array =
      strain === undefined
        ? NO_VERTICES
        : (pressed?.normalVertices?.slice() ?? NO_VERTICES);
    return {
      ...still,
      ...(offsets && {
        corrected: Float32Array.from(gather(offsets, reach)),
        unit: 1,
        offsets: gather(offsets, correctives!.moved),
      }),
      vertices: pressed?.vertices ?? NO_VERTICES,
      shifts: pressed?.positions ?? NO_SHIFTS,
      shaded,
      turns: shaded.length === 0 ? NO_TURNS : Float32Array.from(gather(strain!, shaded)),
      regions: pressed?.regions ?? 0,
      ...(pressed?.missed && { missed: pressed.missed }),
    };
  }

  function light({ bones }: Pick<ISkinRequest, "bones">, solved: ISolvedSkin): ISolvedSkin {
    const { offsets }: ISolvedSkin = solved;
    if (offsets === null) return solved;
    const { moved }: IAutoMovieMeshSkinCorrectives = correctives!;
    spread ??= new Float64Array(size);
    for (let i: number = 0; i < moved.length; ++i)
      for (let k: number = 0; k < 3; ++k)
        spread[3 * moved[i]! +
        k] = offsets[3 * i +
        k]!;
    added ??= new Float64Array(size);
    (shade ??= prepareSkinNormals(mesh, reach, rest, smooth))(bones, spread, added);
    const shading: Float32Array = Float32Array.from(
      gather(added, reach),
      (value) => value * SKIN_TURN_STEPS,
    );
    return { ...solved, shading, offsets: null };
  }
}

/** The vectors of the listed vertices, one after another. */
function gather(
  vectors: Float64Array,
  vertices: ArrayLike<number>,
): Float64Array {
  const out: Float64Array = new Float64Array(3 * vertices.length);
  for (let i: number = 0; i < vertices.length; ++i)
    for (let k: number = 0; k < 3; ++k)
      out[3 * i +
      k] = vectors[3 * vertices[i]! +
      k]!;
  return out;
}
