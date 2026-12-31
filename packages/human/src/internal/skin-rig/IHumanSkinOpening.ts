import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The opening of triangles that a mixture of expressions turns over
 * (`prepareHumanSkinOpening`). The mixed pose uses mesh order in metres.
 */
export interface IHumanSkinOpening {
  /** Number of non-sliver triangles indexed by this opening helper. */
  readonly faceCount: number;

  /** Vertices of a corrective and its normal fan, including hidden and sliver triangles. */
  surround(vertices: Iterable<number>): number[];

  /** The judged triangles with a corner that moves, in ascending order. */
  faces(moved: Uint8Array): Int32Array;

  /** The judged triangles incident to any moved vertex, in ascending order. */
  facesOf(movedVertices: ArrayLike<number>): Int32Array;

  /** Unique corner vertex indices belonging to the given judged triangles. */
  verticesOf(faces: ArrayLike<number>): Int32Array;

  /** Check shared corners until the first rejection, without expanding both masks. */
  sharedCorners(
    first: ReadonlyMap<number, number>,
    second: ReadonlyMap<number, number>,
    accepts: (vertex: number) => boolean,
  ): boolean;

  /** Units sharing a triangle with a given unit. Include earlier batches
   * before the prefix and only later units of its own batch. */
  indexMasks(masks: readonly ReadonlyMap<number, number>[]): (i: number, prefix: number) => Set<number>;

  /**
   * Subset of `faces` whose single-pose edge deformation exceeds the exact
   * half-turnover bound (`|du| |v0| > 0.2 |n0|` or `|dv| |u0| > 0.2 |n0|`).
   * Any triangle below that bound in both poses of a pair cannot turn over
   * when their shifts add.
   */
  strainMask(
    pose: ArrayLike<number>,
    faces: ArrayLike<number>,
  ): Map<number, number>;

  /** The masks contain only nonempty 32-face words in ascending order. */
  turnsTogether(
    parts: IHumanSkinOpening.IPair,
    first: ReadonlyMap<number, number>,
    second: ReadonlyMap<number, number>,
    threshold: number,
    firstStrain?: ReadonlyMap<number, number>,
    secondStrain?: ReadonlyMap<number, number>,
  ): boolean;

  /**
   * Exact ascending list of triangles that the mixture turns over and neither
   * part does, paired with their total rest area in square metres. Without a
   * mixture the shifts of both parts are added.
   */
  inspectTurned(
    mixed: ArrayLike<number> | null,
    parts: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
  ): {
    readonly area: number;
    readonly triangles: Int32Array;
  };

  /**
   * Area at rest of the triangles that the mixture turns over and neither part
   * does, square metres. Without a mixture the shifts of both parts are added.
   */
  turned(
    mixed: ArrayLike<number> | null,
    parts: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
  ): number;

  /**
   * Exact vertex set (within opening reach plus 1-ring shading surround) that
   * `open()` and subsequent normal shading will read for `turnedTriangles`.
   */
  openSupport(turnedTriangles: ArrayLike<number>): Int32Array;

  /**
   * Single-pass 12 mm BFS plan supplying both the vertex support to skin before
   * opening and the precomputed local free-vertex / triangle layout consumed by
   * `open()` so the reach traversal runs only once per pair.
   */
  openPlan(turnedTriangles: ArrayLike<number>): IHumanSkinOpening.IOpenPlan;

  /**
   * The least shift that opens those triangles, by the first copy of each vertex
   * that it may move. Supplying `turnedTriangles` from `inspectTurned` for the
   * same `(mixed, parts, faces)` avoids re-enumerating the turned triangles.
   */
  open(
    mixed: ArrayLike<number>,
    parts: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
    maxRounds?: number,
    turnedTriangles?: ArrayLike<number>,
    plan?: IHumanSkinOpening.IOpenPlan,
  ): Map<number, AutoMovieVector3Tuple>;
}
export namespace IHumanSkinOpening {
  /** Single poses in the prepared vertex order, or mesh order without a packing. */
  export type IPair = readonly [first: ArrayLike<number>, second: ArrayLike<number>];

  /** Precomputed reach BFS plan shared between `openPlan` and `open`. */
  export interface IOpenPlan {
    readonly support: Int32Array;
    readonly free: ReadonlyMap<number, number>;
    readonly vertices: readonly number[];
    readonly triangles: readonly number[];
    readonly queue: readonly number[];
  }
}
