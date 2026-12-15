import type { IAutoMovieSolidZip } from "@automovie/interface";

import { solidZipBand } from "../../internal/solid-join/solidZipBand";
import { solidZipIncreasing } from "../../internal/solid-join/solidZipIncreasing";

/**
 * The two closed vertex sequences a trimmed face meets its trim along, joined
 * by one band of triangles: the edge of a face's kept grid cells nearest a trim
 * loop, and the loop's own vertices (the rail points the blend shares).
 *
 * Callers provide compatible aligned cyclic parameters, usually normalized
 * arclength from the mesh's boundary readers. The zipper orients/rotates each
 * sequence and greedily advances one boundary by comparing the two candidate
 * parameter gaps. With valid disjoint boundary sequences this consumes every
 * boundary edge once and adds no vertices. Simple individual cycles alone do
 * not prove the resulting world triangles are noncrossing, nondegenerate or
 * globally optimal.
 */
export namespace AutoMovieCoreSolidZip {
  /**
   * The band of triangles between two closed sequences.
   *
   * @param a One sequence, at least three vertices.
   * @param b The other, at least three vertices.
   * @returns Triangles as index triples, all of one turning sense in the
   *   parameter plane; the caller turns them outward.
   */
  export function band(
    a: IAutoMovieSolidZip.ISequence,
    b: IAutoMovieSolidZip.ISequence,
  ): [number, number, number][] {
    return solidZipBand(a, b);
  }

  /**
   * A sequence reordered to increase in its parameter from its least value, the
   * parameters unwrapped onto one increasing turn from it.
   *
   * @param s The sequence, in either turning sense.
   * @returns The reordered copy.
   */
  export function increasing(
    s: IAutoMovieSolidZip.ISequence,
  ): IAutoMovieSolidZip.ISequence {
    return solidZipIncreasing(s);
  }
}
