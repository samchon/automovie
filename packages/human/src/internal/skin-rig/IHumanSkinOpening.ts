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

  /** Units sharing a triangle with a given unit. Include earlier batches
   * before the prefix and only later units of its own batch. */
  indexMasks(masks: readonly ReadonlyMap<number, number>[]): (i: number, prefix: number) => Set<number>;

  /** The masks contain only nonempty 32-face words in ascending order. */
  turnsTogether(
    parts: IHumanSkinOpening.IPair,
    first: ReadonlyMap<number, number>,
    second: ReadonlyMap<number, number>,
    threshold: number,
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
  ): Map<number, AutoMovieVector3Tuple>;
}
export namespace IHumanSkinOpening {
  /** Single poses in the prepared vertex order, or mesh order without a packing. */
  export type IPair = readonly [first: ArrayLike<number>, second: ArrayLike<number>];
}
