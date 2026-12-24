/**
 * Why a chart, a feature piece or a named domain was not built.
 *
 * - `invalid-input`: a list, name, address or setting breaks the contract of the
 *   operation.
 * - `conflict`: two parts of the input give one name different values, or claim
 *   the same place.
 * - `limit`: a limit that the caller set was reached. A larger limit helps.
 * - `not-manifold`: an edge has more than two faces or two faces turned against
 *   each other, or the faces around a vertex form no single fan.
 * - `not-connected`: the faces, or the borders to be joined, hang together
 *   nowhere.
 * - `topology`: the surface has another number of borders or handles than the
 *   operation takes.
 * - `closed-surface`: the surface has no border to start from.
 * - `collapsed`: a length or an area vanishes, or a new point cannot be told
 *   from its neighbour.
 * - `ambiguous`: two choices are equal, so none can be preferred.
 * - `geometry`: the geometry engine refused the finished coefficients.
 * - `internal`: the operation broke a rule of its own. This is no fault of the
 *   input.
 */
export type AutoMovieRecoveryRefusalCode =
  | "invalid-input"
  | "conflict"
  | "limit"
  | "not-manifold"
  | "not-connected"
  | "topology"
  | "closed-surface"
  | "collapsed"
  | "ambiguous"
  | "geometry"
  | "internal";
