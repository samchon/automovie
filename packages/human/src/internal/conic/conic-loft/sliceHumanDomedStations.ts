import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

/**
 * Target upper bound on normalized natural-cubic boundary curvature
 * propagation from a truncated left endpoint into the first requested dome
 * station and all spans above it.
 *
 * At `1e-18`, the omitted left boundary's contribution sits two orders below
 * binary64 machine epsilon (`2.22e-16`), leaving six orders of headroom below
 * `1e-12 mm` across both linear station outlines and closing root-parameter
 * outlines.
 */
const DOMED_TAIL_DECAY_TARGET: number = 1e-18;

/**
 * Validate strictly increasing finite abscissae and compute the conservative
 * maximum tail step from `anchor` through `tailEnd`. Returns `0` if invalid.
 */
function prepareMaxTailStep(
  u: readonly number[],
  anchor: number,
  tailEnd: number,
): number {
  const count: number = u.length;
  if (anchor <= 1 || anchor >= count) return 0;
  for (let i: number = 0; i + 1 < count; ++i) {
    const step: number = u[i + 1]! - u[i]!;
    if (!(step > 0) || !Number.isFinite(step)) return 0;
  }
  let maxTailH: number = 0;
  for (let j: number = anchor; j + 1 < count; ++j) {
    const step: number = u[j + 1]! - u[j]!;
    if (step > maxTailH) maxTailH = step;
  }
  const capSpan: number = tailEnd - u[count - 1]!;
  if (capSpan > maxTailH) maxTailH = capSpan;
  if (!(maxTailH > 0)) maxTailH = u[anchor]! - u[anchor - 1]!;
  if (!(maxTailH > 0) || !Number.isFinite(maxTailH)) return 0;
  return maxTailH;
}

/**
 * Compute the largest safe prefix cut index `p` (`1 <= p < anchor`) where BOTH
 * the linear station abscissae `linearKnots` AND (when present) the closing
 * root-distance abscissae `rootKnots` SIMULTANEOUSLY satisfy the natural-cubic
 * boundary truncation bound `<= DOMED_TAIL_DECAY_TARGET` at the exact same `p`.
 *
 * Proof for arbitrary positive non-uniform spacings `h[j] = u[j + 1] - u[j]`:
 * Subtracting the truncated natural-cubic tridiagonal system from the full
 * system on rows `i = p + 1 .. n - 1` leaves a homogeneous recurrence for the
 * curvature error `e[i]` at every `i >= p + 2`. Reverse Thomas elimination
 * from the right boundary yields the exact equality
 * `e[anchor] = (-1)^(anchor - p - 1) * c[p] * prod_{i = p + 1}^{anchor} (h[i - 1] / d[i])`
 * where `d[n - 1] = 2 (h[n - 2] + h[n - 1])` and
 * `d[i] = 2 (h[i - 1] + h[i]) - h[i]^2 / d[i + 1]`.
 * Backward induction gives `d[i] >= 2 h[i - 1] + 1.5 h[i] > 2 h[i - 1]` for
 * every positive knot sequence, so every step factor satisfies
 * `h[i - 1] / d[i] <= h[i - 1] / (2 h[i - 1] + 1.5 h[i]) < 0.5`.
 * Furthermore, subdividing any interior span `h = alpha * h + (1 - alpha) * h`
 * (as `humanConicLoftPart`'s `between()` refinement can) multiplies the bound
 * across the split by strictly less than `1 / (1.5 + 0.5 * alpha) < 2/3 < 1`
 * for every `alpha in (0, 1)`, so certifying the unrefined stations remains a
 * valid upper bound after arbitrary midpoint refinement.
 *
 * Scaling each coordinate's decay by `max(1, maxTailH / minCutH(p))^2` at the
 * same candidate `p` accounts for `(h_tail^2 / 8)` value amplification of
 * boundary curvature errors on coarse tail spans relative to fine intervals
 * adjacent to `p`. Checking both coordinates at the exact same `p` ensures an
 * arbitrarily short step adjacent to a candidate cut cannot invalidate the
 * other coordinate's bound. Returns `0` (conservative full-array fallback)
 * whenever any step is non-positive/non-finite or no `p >= 1` simultaneously
 * certifies both bounds.
 */
function findSimultaneousSafeCutIndex(
  linearKnots: readonly number[],
  linearEnd: number,
  rootKnots: readonly number[] | null,
  anchor: number,
): number {
  const count: number = linearKnots.length;
  const maxTailLinear: number = prepareMaxTailStep(
    linearKnots,
    anchor,
    linearEnd,
  );
  if (!(maxTailLinear > 0)) return 0;

  let maxTailRoot: number = 0;
  if (rootKnots !== null) {
    if (rootKnots.length !== count) return 0;
    maxTailRoot = prepareMaxTailStep(rootKnots, anchor, 0);
    if (!(maxTailRoot > 0)) return 0;
  }

  let linearDecay: number = 1;
  let rootDecay: number = 1;
  for (let p: number = anchor - 1; p >= 1; --p) {
    const row: number = p + 1;

    const hPrevLinear: number = linearKnots[row]! - linearKnots[row - 1]!;
    const hNextLinear: number =
      row + 1 < count ? linearKnots[row + 1]! - linearKnots[row]! : 0;
    linearDecay *= hPrevLinear / (2 * hPrevLinear + 1.5 * hNextLinear);
    const hLeftLinear: number = linearKnots[p]! - linearKnots[p - 1]!;
    const minCutLinear: number = Math.min(hLeftLinear, hPrevLinear);
    const linearRatio: number = Math.max(1, maxTailLinear / minCutLinear);
    const linearCertified: boolean =
      linearDecay * linearRatio * linearRatio <= DOMED_TAIL_DECAY_TARGET;

    let rootCertified: boolean = true;
    if (rootKnots !== null) {
      const hPrevRoot: number = rootKnots[row]! - rootKnots[row - 1]!;
      const hNextRoot: number =
        row + 1 < count ? rootKnots[row + 1]! - rootKnots[row]! : 0;
      rootDecay *= hPrevRoot / (2 * hPrevRoot + 1.5 * hNextRoot);
      const hLeftRoot: number = rootKnots[p]! - rootKnots[p - 1]!;
      const minCutRoot: number = Math.min(hLeftRoot, hPrevRoot);
      const rootRatio: number = Math.max(1, maxTailRoot / minCutRoot);
      rootCertified =
        rootDecay * rootRatio * rootRatio <= DOMED_TAIL_DECAY_TARGET;
    }

    if (linearCertified && rootCertified) return p;
  }
  return 0;
}

/**
 * Trim unused lower wall stations before `from` when building a fallback crown
 * dome loft on a bottom-open family, preserving natural-cubic spline accuracy
 * on `[from, end]` across arbitrary non-uniform station spacings.
 *
 * Simultaneously certifies the truncation bound at the same returned cut index
 * on both the linear station coordinate used by non-closing outlines
 * (`shoulders`, `touch`, `pieces`) and, when `top` is present, the closing
 * root-distance parameter `-sqrt(top.tip - s)` used by `front` and `side`.
 * Returns the original `stations` array unchanged whenever no prefix cut can
 * certify `DOMED_TAIL_DECAY_TARGET` simultaneously for all active coordinates.
 */
export function sliceHumanDomedStations(
  stations: number[],
  from: number,
  top: IAutoMovieHumanConicLoft.ITip | null,
): number[] {
  if (stations.length < 3 || !Number.isFinite(from)) return stations;
  if (top !== null && !(top.tip > top.from)) return stations;

  const wall: number[] = [];
  const wallToInput: number[] = [];
  for (let i: number = 0; i < stations.length; ++i) {
    const s: number = stations[i]!;
    if (top === null || s < top.from) {
      wall.push(s);
      wallToInput.push(i);
    }
  }
  if (top !== null) {
    wall.push(top.from);
    wallToInput.push(-1);
  }
  const target: number = top === null ? from : Math.min(from, top.from);
  let anchor: number = 0;
  while (anchor < wall.length && wall[anchor]! < target) ++anchor;
  if (anchor <= 1 || anchor >= wall.length) return stations;

  let rootKnots: number[] | null = null;
  if (top !== null) {
    rootKnots = new Array<number>(wall.length);
    for (let i: number = 0; i < wall.length; ++i) {
      const delta: number = top.tip - wall[i]!;
      if (!(delta >= 0)) return stations;
      rootKnots[i] = -Math.sqrt(delta);
    }
  }

  const linearEnd: number = top === null ? wall[wall.length - 1]! : top.tip;
  const cut: number = findSimultaneousSafeCutIndex(
    wall,
    linearEnd,
    rootKnots,
    anchor,
  );
  if (cut <= 0) return stations;

  const inputCut: number = wallToInput[cut]!;
  if (inputCut <= 0 || inputCut >= stations.length - 1) return stations;
  return stations.slice(inputCut);
}
