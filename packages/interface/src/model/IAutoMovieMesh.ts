import type { IAutoMovieMeshContact } from "./IAutoMovieMeshContact";
import type { IAutoMovieMeshMorphTarget } from "./IAutoMovieMeshMorphTarget";
import type { IAutoMovieMeshPhysicalVertices } from "./IAutoMovieMeshPhysicalVertices";
import type { IAutoMovieMeshSkin } from "./IAutoMovieMeshSkin";

/**
 * Explicit triangle-mesh geometry: imported, baked, or deterministically
 * generated.
 *
 * Unlike a compact {@link IAutoMoviePrimitiveShape}, a mesh carries explicit
 * vertex data. Supported ingest reads glTF, GLB or VRM appearance; no FBX
 * importer exists. Authors name a generator rather than transcribing bulk
 * arrays.
 *
 * Attributes follow glTF's parallel flat arrays indexed by vertex: `positions`
 * is `[x0,y0,z0, x1,y1,z1, ...]`, so its length is `3 * vertexCount`. `normals`
 * and `uvs` align to the same vertex order. `skin` binds vertices to
 * links of the rig or to the model's own rigid parts; `targets` displace them before
 * skinning.
 *
 * Each flat array is a plain one or a typed one. A plain array keeps 64-bit
 * values and a `Float32Array` keeps the 32-bit values that a picture or a file
 * takes. Both are read alike, and a reader changes neither.
 *
 * Reference: glTF 2.0 mesh primitive attributes.
 */
export interface IAutoMovieMesh {
  /** Flat vertex positions `[x,y,z,...]` in meters. Length is `3 * vertexCount`. */
  positions: number[] | Float32Array;

  /**
   * Optional physical source correspondence, aligned with render vertices. A
   * numeric entry in `vertices` references `sources`; `null` keeps position
   * welding. Omission makes every vertex position-derived.
   *
   * Source ids are nonnegative safe integers; domains are nonblank strings
   * naming an actual physical instance's equivalence context. Equal domain and
   * id identify one point duplicated for attributes; contact alone never
   * identifies two points. Every alias must occupy the same topology-grid cell.
   * Reusing a pair across placed meshes asserts the same point in their shared
   * frame. The table survives composition, and its indices carry no physical
   * meaning. It supplies topology, not geometry-validity exemptions.
   */
  physicalVertices?: IAutoMovieMeshPhysicalVertices;

  /**
   * Flat vertex normals `[x,y,z,...]`, aligned to `positions`; `null` if
   * absent.
   */
  normals: number[] | Float32Array | null;

  /**
   * Flat texture coordinates `[u,v,...]`, aligned to `positions`; `null` if
   * absent.
   */
  uvs: number[] | Float32Array | null;

  /**
   * Further coordinate sets, each aligned to `positions` as `uvs` is. A texture
   * binding reads entry `i` as set `i + 1`, as glTF's `TEXCOORD_1` and up; a
   * second set carries baked light or a label beside a repeating material.
   *
   * @maxItems 3
   */
  moreUvs?: (number[] | Float32Array)[];

  /**
   * Optional linear RGB multipliers `[r,g,b,...]`, one triple per vertex,
   * components finite in `[0,1]`. Omission means white, with no buffer. They
   * multiply material and texture base colour, never opacity or light.
   */
  colors?: number[] | Float32Array;

  /**
   * Optional per-vertex factor on the slopes of the material's normal map,
   * finite and nonnegative; it deepens or flattens relief, such as wrinkles
   * over a joint. It scales `normalTexture` alone. glTF has no ratified
   * attribute for it, so an exported asset omits it. Omission means one, with
   * no buffer.
   */
  reliefWeights?: number[] | Float32Array;

  /**
   * Triangle indices into the vertex arrays, three per triangle; `null` for a
   * non-indexed mesh, whose vertices are taken in order.
   */
  indices: number[] | Uint16Array | Uint32Array | null;

  /**
   * Source faces of the single connected mesh drawn for one named cage in
   * its owning assembly occurrence. Face keys are local to that cage.
   *
   * In triangle order, the ranges partition all triangles without gaps or
   * overlaps. Triangle i uses entries 3i through 3i + 2 of `indices`, or the
   * corresponding vertices when `indices` is null. An empty list describes
   * an empty mesh. Omit when the mesh has no cage provenance.
   */
  faceRanges?: readonly {
    /** Literal key of the original polygon in the cage's faces. */
    readonly face: string;

    /** Zero-based ordinal of the first triangle in this range. */
    readonly first: number;

    /** Positive number of consecutive triangles in this range. */
    readonly count: number;

    /** Null for a quad, otherwise the zero-based polygon corner whose chart contains these triangles. */
    readonly corner: number | null;
  }[];

  /** What the vertices follow, or `null` for rigid/static geometry. */
  skin: IAutoMovieMeshSkin | null;

  /**
   * Optional morph targets, displacements added before skinning by weight.
   * Omission means none, with no morph buffers.
   */
  targets?: IAutoMovieMeshMorphTarget[];

  /**
   * Optional contact of the skin's regions, resolved per pose after skinning
   * as a sparse displacement. Omission resolves none.
   */
  contact?: IAutoMovieMeshContact;
}
