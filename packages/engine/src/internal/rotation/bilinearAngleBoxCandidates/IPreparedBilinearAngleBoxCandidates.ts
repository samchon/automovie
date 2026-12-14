/*
 * Candidate full angles for maximizing the absolute bilinear form
 * `[cos(x/2),sin(x/2)] M [cos(y/2),sin(y/2)]^T` on a degree-valued box. Matrix
 * entries are row-major. Reference coordinates are clipped to the box. The list
 * contains the reference, feasible top singular-vector pair, each boundary's
 * sinusoidal maximum and reference point, and all corners.
 *
 * For equal singular values, an orthogonal matrix's optimal set is
 * `x-sign*y=phase+360*k`. Reference projections onto both orthogonal limiting
 * families are always added. For other matrices these are merely additional
 * feasible candidates: they never exclude the SVD or boundary maxima. No
 * numerical-rank threshold changes the candidate set.
 *
 * The caller scores actual reconstructed rotations. This operation neither
 * scores quaternion composition nor turns coupled joint limits into a box.
 * Invalid ordered inputs throw; unrepresentable whole-turn indices
 * return null so a caller can retain its existing general solver. The
 * preparation owns a box's range admission, endpoints, boundary sines and
 * cosines and range-only bounds; a target owns its aliases, candidate list and
 * reference. On a bounded interval narrower than a half-turn, one nearest alias
 * suffices when the fixed width proves the remaining turns cannot enter.
 *
 * Method: David Eberly, Constrained Quaternions Using Euler Angles, sections
 * 2.3 and 3.1–3.5:
 * https://www.geometrictools.com/Documentation/ConstrainedQuaternions.pdf The
 * general two-by-two SVD and limiting-family projections are derived below.
 */
/**
 * Fixed-box preparation with query-local matrices, references and candidates:
 * a fresh candidate list or refusal for each matrix/reference on this box.
 */
export interface IPreparedBilinearAngleBoxCandidates {
  /**
   * Preserve direct enumeration, candidate order and query-local alias
   * ownership.
   */
  (
    matrix: readonly [number, number, number, number],
    reference: readonly [number, number],
  ): [number, number][] | null;

  /**
   * Completed [x0,y0,x1,y1,...] list in the same order, without per-pair
   * tuples. When `into` is supplied, it is cleared and overwritten in place.
   */
  fromScalarsFlat(
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
    into?: number[],
  ): number[] | null;

  /**
   * Same row-major objective and reference, without allocating argument
   * tuples.
   */
  fromScalars(
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
  ): [number, number][] | null;
}
