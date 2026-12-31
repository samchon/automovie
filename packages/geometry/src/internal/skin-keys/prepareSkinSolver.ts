import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import type { ISkinMiss } from "../skinning/ISkinMiss";
import { prepareFoldOffsets } from "../skinning/prepareFoldOffsets";
import { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import { prepareSkinPose } from "../skinning/prepareSkinPose";
import { withSkinMiss } from "../skinning/withSkinMiss";
import { INT16_STEPS } from "./INT16_STEPS";
import type { ISkinRequest } from "./ISkinRequest";
import type { ISkinSolver } from "./ISkinSolver";
import type { ISkinSource } from "./ISkinSource";
import type { ISolvedSkin } from "./ISolvedSkin";
import { SKIN_TURN_STEPS } from "./SKIN_TURN_STEPS";
import { nameSkinLinks } from "./nameSkinLinks";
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
  { mesh, rest, reach, index, smooth, parts }: ISkinSource,
): ISkinSolver {
  const correctives: IAutoMovieMeshSkinCorrectives | undefined = mesh.skin?.correctives;
  const size: number = mesh.positions.length;
  const isResting = prepareRestingLinks(rest, nameSkinLinks(mesh));
  const presses: boolean = mesh.contact !== undefined ||
    mesh.skin?.strain !== undefined;
  let correct: ReturnType<typeof prepareFoldOffsets> | undefined;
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
  const pose = prepareSkinPose(mesh, rest);
  return {
    solve: (request) => evaluate(request, false),
    draw: (request) => evaluate(request, true),
    light({ bones }, solved) {
      // A key may be lit after other poses have been evaluated.
      if (solved.offsets === null) return solved;
      pose.begin();
      const { moved }: IAutoMovieMeshSkinCorrectives = correctives!;
      spread ??= new Float64Array(size);
      for (let i: number = 0; i < moved.length; ++i)
        for (let k: number = 0; k < 3; ++k)
          spread[3 * moved[i]! + k] = solved.offsets[3 * i + k]!;
      return illuminate(bones, solved, spread);
    },
  };

  function evaluate(
    { bones, driven, resolved }: ISkinRequest,
    draw: boolean,
  ): ISolvedSkin {
    pose.begin();
    const resting: boolean = isResting(bones);
    if (resting && resolved.every((weight) => weight === 0)) return still;
    let offsets: Float64Array | undefined;
    if (correctives && !resting) {
      correct ??= parts?.folds() ?? prepareFoldOffsets(mesh, rest);
      offsets = correct.evaluate(bones, pose.read);
    }
    if (presses)
      press ??= prepareMeshContact(mesh, rest, {
        ...(index && { index }),
        ...(parts && { strain: parts.strain }),
      }, pose).instantiate();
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
        : (pressed?.normalVertices ?? NO_VERTICES);
    const missed: ISkinMiss | undefined = withSkinMiss(
      pressed?.missed,
      { short: offsets && correct?.short },
    );
    // Only a deferred light needs a copy of the full-precision offsets.
    const solved: ISolvedSkin = {
      corrected: offsets ? gather(Float32Array, offsets, reach) : flat,
      unit: offsets ? 1 : 0,
      shading: flat,
      offsets: !draw && offsets
        ? gather(Float64Array, offsets, correctives!.moved)
        : null,
      vertices: pressed?.vertices ?? NO_VERTICES,
      shifts: pressed?.positions ?? NO_SHIFTS,
      shaded,
      turns: shaded.length === 0 ? NO_TURNS : gather(Float32Array, strain!, shaded),
      regions: pressed?.regions ?? 0,
      ...(missed && { missed }),
    };
    return draw && offsets ? illuminate(bones, solved, offsets) : solved;
  }

  function illuminate(
    bones: ISkinRequest["bones"],
    solved: ISolvedSkin,
    offsets: Float64Array,
  ): ISolvedSkin {
    added ??= new Float64Array(size);
    shade ??= parts?.normals() ?? prepareSkinNormals(mesh, reach, rest, smooth);
    // No longer than a stored component reaches, so that a key rounds what is drawn here.
    const dulled: number = shade(bones, offsets, added, INT16_STEPS / SKIN_TURN_STEPS, pose.read);
    const missed: ISkinMiss | undefined = withSkinMiss(solved.missed, { dulled });
    const shading: Float32Array = gather(Float32Array, added, reach, SKIN_TURN_STEPS);
    return { ...solved, shading, offsets: null, ...(missed && { missed }) };
  }
}

/** Gather directly into the component width retained by this surface. */
function gather<T extends Float32Array | Float64Array>(
  Storage: new (length: number) => T,
  vectors: Float64Array,
  vertices: ArrayLike<number>,
  scale: number = 1,
): T {
  const out: T = new Storage(3 * vertices.length);
  for (let i: number = 0; i < vertices.length; ++i)
    for (let k: number = 0; k < 3; ++k)
      out[3 * i + k] = vectors[3 * vertices[i]! + k]! * scale;
  return out;
}
