import type { IAutoMovieShapeWeight } from "./IAutoMovieShapeWeight";

/**
 * One morph target of a mesh: per-vertex displacements added to the rest
 * geometry in proportion to the target's weight, before skinning (glTF morph
 * targets with relative deltas).
 *
 * The weight comes from the channel of the same name, or from `weight`, which follows
 * values of the pose. Deformed position is `p + sum(w_t * positions_t)` and normal `n + sum(w_t * normals_t)`, then skinned.
 *
 * A target stores its deltas densely, one triple per mesh vertex, or sparsely
 * as a glTF 2.0 sparse accessor does: `indices` lists the moved vertices in
 * strictly increasing order and each delta array holds one triple per index,
 * every other vertex moving by zero.
 */
export interface IAutoMovieMeshMorphTarget {
  /**
   * Nonempty name, unique within the mesh. The channel of this name weighs it, matching
   * exactly first and then ignoring case.
   *
   * @minLength 1
   */
  name: string;

  /**
   * Vertices the deltas belong to, strictly increasing integers in
   * `[0, vertexCount)`; `null` or omission stores one triple per mesh vertex.
   * A prepared or decoded skin may carry a `Uint32Array` view instead.
   */
  indices?: number[] | Uint32Array | null;

  /**
   * Flat position deltas `[dx,dy,dz,...]` in metres, in the mesh's own frame:
   * one triple per entry of `indices`, or per mesh vertex when `indices` is
   * `null`. A prepared or decoded skin may carry a quantized `Float32Array`.
   */
  positions: number[] | Float32Array;

  /**
   * Flat normal deltas `[dx,dy,dz,...]`, laid out as `positions`; `null`
   * leaves normals unchanged by this target. A prepared or decoded skin may
   * carry a quantized `Float32Array`.
   */
  normals: number[] | Float32Array | null;

  /**
   * What gives its weight from the values of a pose. Absent, the channel of its own name gives it,
   * and without such a channel it is zero.
   */
  weight?: IAutoMovieShapeWeight;
}
