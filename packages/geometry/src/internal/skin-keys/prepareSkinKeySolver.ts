import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { prepareMeshContact } from "../implicit-surface/prepareMeshContact";
import { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import { prepareSkinOffsets } from "../skinning/prepareSkinOffsets";
import { INT16_STEPS } from "./INT16_STEPS";
import type { ISkinKeyRequest } from "./ISkinKeyRequest";
import type { ISkinKeySolver } from "./ISkinKeySolver";
import type { ISkinKeySource } from "./ISkinKeySource";
import type { ISkinSurface } from "./ISkinSurface";
import { sameResolvedBones } from "./sameResolvedBones";

const NO_VERTICES: Int32Array = new Int32Array(0);
const NO_TURNS: Float32Array = new Float32Array(0);
const NO_SHIFTS: Float64Array = new Float64Array(0);
const NO_STEPS: Int16Array = new Int16Array(0);

/**
 * Prepare the solver of a motion's skin keys.
 *
 * It takes a pose to the surface that is drawn there: the correctives' displacements, then the contact that starts from them. It
 * needs nothing of the scene, so any thread that holds the source's plain data
 * solves the same surface to the bit.
 */
export function prepareSkinKeySolver({
  mesh,
  rest,
  helpers,
  reach,
  shading,
  index,
}: ISkinKeySource): ISkinKeySolver {
  const correctives: IAutoMovieMeshSkinCorrectives | undefined =
    mesh.skin?.correctives;
  const strained: boolean = mesh.skin?.strain !== undefined;
  const { positions, normals }: typeof mesh = mesh;
  const correct:
    | ReturnType<typeof prepareSkinOffsets>
    | undefined =
    correctives === undefined
      ? undefined
      : prepareSkinOffsets(mesh, rest, helpers);
  const project:
    | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
    | undefined =
    mesh.contact === undefined && !strained
      ? undefined
      : prepareMeshContact(
          mesh,
          rest,
          helpers,
          index === undefined ? undefined : { index },
        ).instantiate();
  /** Where the strain writes its normals. */
  const strain: Float64Array | undefined =
    strained && normals !== null
      ? new Float64Array(positions.length)
      : undefined;
  let light:
    | ReturnType<typeof prepareSkinNormals>
    | undefined;
  /** One vector per source vertex, in the layout that shading reads. */
  let spread: Float64Array | undefined;
  let turned: Float64Array | undefined;
  return { solve, shade };

  function solve(
    { bones, helpers: joints, driven, resolved }: ISkinKeyRequest,
  ): ISkinSurface {
    // The rest pose keeps the rest shape to the bit.
    const offsets: Float64Array | undefined =
      correct === undefined || sameResolvedBones(rest, bones)
        ? undefined
        : correct(bones, joints);
    const pressed: AutoMovieGeometryImplicitSkinning.IDisplacement | undefined =
      project?.(
        bones,
        driven,
        joints,
        strain,
        resolved === undefined ? undefined : (): typeof resolved => resolved,
        offsets,
      );
    const lit: Int32Array =
      strain === undefined || pressed?.normalVertices === undefined
        ? NO_VERTICES
        : pressed.normalVertices.slice();
    const turns: Float32Array =
      lit.length === 0 ? NO_TURNS : new Float32Array(3 * lit.length);
    // The turns are laid on the light of the corrected surface.
    const base: ArrayLike<number> =
      lit.length === 0 || offsets === undefined
        ? shading
        : relight(bones, joints, offsets);
    for (let i: number = 0; i < lit.length; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const at: number = 3 * lit[i]! + k;
        turns[3 * i + k] = strain![at]! - base[at]!;
      }
    return {
      ...pack(offsets),
      shading: NO_STEPS,
      offsets: offsets === undefined ? null : gather(offsets),
      vertices: pressed?.vertices ?? NO_VERTICES,
      shifts: pressed?.positions ?? NO_SHIFTS,
      shaded: lit,
      turns,
      ...(pressed?.missed && { missed: pressed.missed }),
    };
  }

  /** Round the displacements in the correctives' reach to steps of the largest. */
  function pack(
    offsets: Float64Array | undefined,
  ): Pick<ISkinSurface, "corrected" | "unit"> {
    const corrected: Int16Array = new Int16Array(3 * reach.length);
    if (offsets === undefined) return { corrected, unit: 0 };
    let most: number = 0;
    for (let i: number = 0; i < reach.length; ++i)
      for (let at: number = 3 * reach[i]!, k: number = at; k < at + 3; ++k)
        most = Math.max(most, Math.abs(stepOf(offsets, k)));
    const unit: number = most / INT16_STEPS;
    if (unit !== 0)
      for (let i: number = 0; i < reach.length; ++i)
        for (let k: number = 0; k < 3; ++k)
          corrected[3 * i +
            k] =
            Math.round(stepOf(offsets, 3 * reach[i]! + k) / unit);
    return { corrected, unit };
  }

  /** What the drawn position keeps of a displacement. */
  function stepOf(offsets: Float64Array, at: number): number {
    return positions[at]! + offsets[at]! - positions[at]!;
  }

  function gather(offsets: Float64Array): Float64Array {
    const { moved }: IAutoMovieMeshSkinCorrectives = correctives!;
    const out: Float64Array = new Float64Array(3 * moved.length);
    for (let i: number = 0; i < moved.length; ++i)
      for (let k: number = 0; k < 3; ++k)
        out[3 * i +
        k] = offsets[3 * moved[i]! +
        k]!;
    return out;
  }

  /** Shade the reach of the correctives anew under one pose's displacements. */
  function relight(
    bones: ISkinKeyRequest["bones"],
    joints: ISkinKeyRequest["helpers"],
    offsets: Float64Array,
  ): Float64Array {
    turned ??= Float64Array.from(shading);
    for (let i: number = 0; i < reach.length; ++i)
      for (let at: number = 3 * reach[i]!, k: number = at; k < at + 3; ++k)
        turned[k] = shading[k]!;
    light ??= prepareSkinNormals(mesh, reach, rest, helpers);
    light(bones, offsets, turned, joints);
    return turned;
  }

  function shade(
    { bones, helpers: joints }: ISkinKeyRequest,
    offsets: Float64Array | null,
  ): Int16Array {
    if (correctives === undefined) return NO_STEPS;
    let source: ArrayLike<number> = shading;
    if (offsets !== null) {
      const { moved }: IAutoMovieMeshSkinCorrectives = correctives;
      spread ??= new Float64Array(positions.length);
      for (let i: number = 0; i < moved.length; ++i)
        for (let k: number = 0; k < 3; ++k)
          spread[3 * moved[i]! +
          k] = offsets[3 * i +
          k]!;
      source = relight(bones, joints, spread);
    }
    const steps: Int16Array = new Int16Array(3 * reach.length);
    for (let i: number = 0; i < reach.length; ++i)
      for (let k: number = 0; k < 3; ++k)
        steps[3 * i + k] = Math.round(source[3 * reach[i]! + k]! * INT16_STEPS);
    return steps;
  }
}
