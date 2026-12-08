/**
 * Injectable sampling and site-plane parameters for taut bare-source
 * anatomical tape measurement (`readHumanNativeTapes`).
 *
 * Scientific and anatomical basis (`Source` + `Derived`):
 * - ISO 8559-1 / ANSUR II circumference tapes measure the convex-hull
 *   perimeter of horizontal cross-sections over skin, bridging concavities
 *   such as the intergluteal or submammary clefts.
 * - `wallSites`: horizontal trunk material stations (mm) for hip, omphalion,
 *   underbust, and neck girths; bust girth is evaluated on the horizontal
 *   plane through the breast source's most anterior sampled apex.
 * - `longitudinalSamples`, `rootTolerance`, `maxRootIterations`: numerical
 *   quadrature and bracketed-root tolerances for finding the breast-plane
 *   crossing curves.
 */
export interface IHumanNativeTapeParams {
  /** Material stations (mm) along the trunk axis for the four fixed-level tapes. */
  readonly wallSites: {
    readonly hip: number;
    readonly omphalion: number;
    readonly underbust: number;
    readonly neck: number;
  };
  /** Material profile identifier passed to `constructionNativeProfile`. */
  readonly materialTag: string;
  /** Number of longitudinal intervals along the breast domain for apex & crossing search (>= 4). */
  readonly longitudinalIntervals: number;
  /** Bracketed-root stopping tolerance for breast-plane intersection, mm (> 0). */
  readonly rootTolerance: number;
  /** Maximum bracketed-root iterations per crossing (>= 1). */
  readonly maxRootIterations: number;
}
