import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanEyelidArches } from "./IHumanEyelidArches";

/**
 * Sample a closed counter-clockwise palpebral loop from paired upper and lower
 * frontal arches with sampling-invariant rational conic canthal fillets.
 *
 * Mathematical basis:
 * - Each arch is evaluated as a Fritsch–Carlson monotone-preserving C1 cubic
 *   Hermite spline in lateral coordinate `z`: interior knot slopes take the
 *   weighted harmonic mean of adjacent secants where their signs match and zero
 *   at local extrema (guaranteeing zero overshoot on steep canthal approaches
 *   while reproducing linear spans identically on non-uniform knots).
 * - At each canthal corner with positive fillet setback `d` (`medialTipFilletMm`
 *   at `z0`, `lateralTipFilletMm` at `z1`, falling back to `tipFilletMm`), the
 *   upper and lower Hermite curves are trimmed at `d` from the tip and joined
 *   by an exact rational quadratic Bézier conic arc tangent to both arches at
 *   their trim points, with circular-arc weight `w = cos(beta / 2)` from the
 *   interior tangent-intersection angle `beta`. Because the arc is evaluated
 *   analytically, the resulting canthal geometry is strictly sampling-invariant,
 *   convex inside its tangent triangle, and perturbs no interior point beyond
 *   `d` of either canthus.
 */
export function sampleHumanEyelidArches(
  arches: IHumanEyelidArches,
  samplesPerArch: number,
): AutoMovieVector2Tuple[] {
  if (arches.upper.length < 2 || arches.lower.length < 2)
    throw new Error("eyelid arches require at least two control points per lid");
  if (!Number.isInteger(samplesPerArch) || samplesPerArch < 2)
    throw new Error(
      "eyelid arch sampling requires an integer count of at least two samples per arch",
    );
  const medialFillet: number = arches.medialTipFilletMm ?? arches.tipFilletMm;
  const lateralFillet: number = arches.lateralTipFilletMm ?? arches.tipFilletMm;
  if (arches.tipFilletMm < 0 || medialFillet < 0 || lateralFillet < 0)
    throw new Error("eyelid tipFilletMm must be non-negative");
  assertStrictlyIncreasingLateral(arches.upper, "upper");
  assertStrictlyIncreasingLateral(arches.lower, "lower");

  const z0: number = arches.upper[0]![0];
  const z1: number = arches.upper.at(-1)![0];
  const span: number = z1 - z0;
  const upperSpline: IArchSpline = prepareMonotoneHermite(arches.upper);
  const lowerSpline: IArchSpline = prepareMonotoneHermite(arches.lower);

  const dMed: number = Math.min(medialFillet, span * 0.25);
  const dLat: number = Math.min(lateralFillet, span * 0.25);
  const latArc: IConicArc | null =
    dLat > 0
      ? buildCanthalConic(
          z1,
          z1 - dLat,
          lowerSpline,
          upperSpline,
          1,
        )
      : null;
  const medArc: IConicArc | null =
    dMed > 0
      ? buildCanthalConic(
          z0,
          z0 + dMed,
          upperSpline,
          lowerSpline,
          -1,
        )
      : null;

  const pts: AutoMovieVector2Tuple[] = [];
  // Upper arch: lateral canthus (z1) to medial canthus (z0).
  for (let k: number = 0; k < samplesPerArch; ++k) {
    const share: number = k / samplesPerArch;
    const z: number = z1 + (z0 - z1) * share;
    if (latArc !== null && z > z1 - dLat) {
      const s: number = (z1 - z) / dLat;
      pts.push(evalConic(latArc, 0.5 + 0.5 * s));
    } else if (medArc !== null && z < z0 + dMed) {
      const s: number = (z0 + dMed - z) / dMed;
      pts.push(evalConic(medArc, 0.5 * s));
    } else {
      pts.push([z, upperSpline.value(z)]);
    }
  }
  // Lower arch: medial canthus (z0) to lateral canthus (z1).
  for (let k: number = 0; k < samplesPerArch; ++k) {
    const share: number = k / samplesPerArch;
    const z: number = z0 + (z1 - z0) * share;
    if (medArc !== null && z < z0 + dMed) {
      const s: number = (z - z0) / dMed;
      pts.push(evalConic(medArc, 0.5 + 0.5 * s));
    } else if (latArc !== null && z > z1 - dLat) {
      const s: number = (z - (z1 - dLat)) / dLat;
      pts.push(evalConic(latArc, 0.5 * s));
    } else {
      pts.push([z, lowerSpline.value(z)]);
    }
  }
  return pts;
}

interface IArchSpline {
  readonly value: (z: number) => number;
  readonly slope: (z: number) => number;
}

interface IConicArc {
  readonly p0: AutoMovieVector2Tuple;
  readonly p1: AutoMovieVector2Tuple;
  readonly p2: AutoMovieVector2Tuple;
  readonly weight: number;
}

function prepareMonotoneHermite(
  pts: readonly AutoMovieVector2Tuple[],
): IArchSpline {
  const n: number = pts.length;
  const h: number[] = new Array<number>(n - 1);
  const delta: number[] = new Array<number>(n - 1);
  for (let i: number = 0; i < n - 1; ++i) {
    h[i] = pts[i + 1]![0] - pts[i]![0];
    delta[i] = (pts[i + 1]![1] - pts[i]![1]) / h[i]!;
  }
  const m: number[] = new Array<number>(n);
  m[0] = delta[0]!;
  m[n - 1] = delta[n - 2]!;
  for (let i: number = 1; i < n - 1; ++i) {
    const d0: number = delta[i - 1]!;
    const d1: number = delta[i]!;
    if (d0 * d1 <= 0) {
      m[i] = 0;
    } else {
      // Fritsch–Carlson Brodlie harmonic mean for non-uniform knot spacings.
      const w1: number = 2 * h[i]! + h[i - 1]!;
      const w2: number = h[i]! + 2 * h[i - 1]!;
      m[i] = (w1 + w2) / (w1 / d0 + w2 / d1);
    }
  }
  // Enforce Fritsch–Carlson monotonicity circle (alpha^2 + beta^2 <= 9) on each span.
  for (let i: number = 0; i < n - 1; ++i) {
    const d: number = delta[i]!;
    if (Math.abs(d) < 1e-12) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const alpha: number = m[i]! / d;
    const beta: number = m[i + 1]! / d;
    const norm: number = Math.hypot(alpha, beta);
    if (norm > 3) {
      const tau: number = 3 / norm;
      m[i] = tau * alpha * d;
      m[i + 1] = tau * beta * d;
    }
  }

  function locate(z: number): number {
    let i: number = 0;
    while (i + 1 < n - 1 && pts[i + 1]![0] < z) ++i;
    return i;
  }

  return {
    value: (z: number): number => {
      if (z <= pts[0]![0]) return pts[0]![1];
      if (z >= pts[n - 1]![0]) return pts[n - 1]![1];
      const i: number = locate(z);
      const hi: number = h[i]!;
      const t: number = (z - pts[i]![0]) / hi;
      const t2: number = t * t;
      const t3: number = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * pts[i]![1] +
        (t3 - 2 * t2 + t) * (m[i]! * hi) +
        (-2 * t3 + 3 * t2) * pts[i + 1]![1] +
        (t3 - t2) * (m[i + 1]! * hi)
      );
    },
    slope: (z: number): number => {
      if (z <= pts[0]![0]) return m[0]!;
      if (z >= pts[n - 1]![0]) return m[n - 1]!;
      const i: number = locate(z);
      const hi: number = h[i]!;
      const t: number = (z - pts[i]![0]) / hi;
      const t2: number = t * t;
      return (
        ((6 * t2 - 6 * t) * (pts[i]![1] - pts[i + 1]![1])) / hi +
        (3 * t2 - 4 * t + 1) * m[i]! +
        (3 * t2 - 2 * t) * m[i + 1]!
      );
    },
  };
}

/**
 * Construct an exact G1 rational quadratic Bézier fillet joining `startSpline`
 * to `endSpline` at trim coordinate `zTrim` around canthal tip `zTip`
 * (`outwardSign = +1` for lateral tip `z1`, `-1` for medial tip `z0`).
 */
function buildCanthalConic(
  zTip: number,
  zTrim: number,
  startSpline: IArchSpline,
  endSpline: IArchSpline,
  outwardSign: 1 | -1,
): IConicArc {
  const p0: AutoMovieVector2Tuple = [zTrim, startSpline.value(zTrim)];
  const p2: AutoMovieVector2Tuple = [zTrim, endSpline.value(zTrim)];
  const m0: number = startSpline.slope(zTrim);
  const m2: number = endSpline.slope(zTrim);
  const setback: number = Math.abs(zTip - zTrim);

  // Intersect tangent lines y = y0 + m0*(z - zTrim) and y = y2 + m2*(z - zTrim).
  let dzI: number = setback;
  const denom: number = m0 - m2;
  if (Math.abs(denom) > 1e-9) {
    const raw: number = ((p2[1] - p0[1]) / denom) * outwardSign;
    if (raw > 0) {
      // Keep the control vertex strictly outside zTrim and bounded near the true corner.
      dzI = Math.min(Math.max(raw, 0.25 * setback), 1.25 * setback);
    }
  }
  const zI: number = zTrim + outwardSign * dzI;
  const yI: number =
    0.5 * (p0[1] + m0 * (zI - zTrim) + p2[1] + m2 * (zI - zTrim));
  const p1: AutoMovieVector2Tuple = [zI, yI];

  // Circular-arc conic weight w = cos(interiorAngle / 2) from the two tangent legs.
  const v0: AutoMovieVector2Tuple = [p0[0] - p1[0], p0[1] - p1[1]];
  const v2: AutoMovieVector2Tuple = [p2[0] - p1[0], p2[1] - p1[1]];
  const l0: number = Math.hypot(v0[0], v0[1]);
  const l2: number = Math.hypot(v2[0], v2[1]);
  let weight: number = Math.SQRT1_2;
  if (l0 > 1e-12 && l2 > 1e-12) {
    const cosAngle: number = Math.max(
      -1,
      Math.min(1, (v0[0] * v2[0] + v0[1] * v2[1]) / (l0 * l2)),
    );
    weight = Math.max(0.25, Math.min(0.95, Math.sqrt(0.5 * (1 + cosAngle))));
  }
  return { p0, p1, p2, weight };
}

function evalConic(arc: IConicArc, t: number): AutoMovieVector2Tuple {
  const u: number = 1 - t;
  const w0: number = u * u;
  const w1: number = 2 * arc.weight * u * t;
  const w2: number = t * t;
  const denom: number = w0 + w1 + w2;
  return [
    (w0 * arc.p0[0] + w1 * arc.p1[0] + w2 * arc.p2[0]) / denom,
    (w0 * arc.p0[1] + w1 * arc.p1[1] + w2 * arc.p2[1]) / denom,
  ];
}

function assertStrictlyIncreasingLateral(
  pts: readonly AutoMovieVector2Tuple[],
  label: string,
): void {
  for (let i: number = 1; i < pts.length; ++i) {
    if (!(pts[i]![0] > pts[i - 1]![0]))
      throw new Error(
        `eyelid ${label} arch lateral coordinates must strictly increase`,
      );
  }
}
