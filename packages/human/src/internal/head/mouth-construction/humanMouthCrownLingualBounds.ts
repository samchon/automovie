import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanTongueSupportQuery } from "./IHumanTongueSupportQuery";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Closed-form lingual support bound for each tongue section against all
 * overlapping crowns on the +Z side.
 *
 * Between adjacent held rows of a crown, shape-preserving monotone cubics
 * (Fritsch and Butland 1984) keep every intermediate section within the
 * bracketing rows' convex hull. Slicing each held conic quarter and inter-row
 * ruling directly at the tongue section's plane `x = q.x` gives the exact
 * lingual support (`-Z` supporting face, Jolt `ConvexHullShape::GetSupportingFace`,
 * MIT) at that sagittal plane without AABB phantom corners on angled incisors.
 * The section stays inside its widest place at every height, so the least
 * support over its vertical span clears it.
 *
 * @param teeth Placed crowns (both jaws).
 * @param queries Tongue sections along the length, mm.
 * @returns Per query, the tightest lingual support bound `zBound` (mm) such
 *   that `half <= zBound - clearance` clears every overlapping crown, or
 *   `Infinity` if no crown overlaps the section.
 */
export function humanMouthCrownLingualBounds(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  queries: readonly IHumanTongueSupportQuery[],
): number[] {
  const crowns: IPreparedCrown[] = [];
  for (const tooth of teeth) {
    if (!(tooth.neck[2] > 0)) continue;
    const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
    const w: number = crown.shoulder / (1 - crown.shoulder);
    const tip: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [1, tooth.neck],
      [tooth.crown.height, crown.axis],
    ]);
    let xMin: number = tip[0];
    let xMax: number = tip[0];
    const rows: IPreparedCrown["rows"] = crown.held.map(
      ([above, half, labial, lingual]: readonly [
        number,
        number,
        number,
        number,
      ]) => {
        const c: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
          [1, tooth.neck],
          [above, crown.axis],
        ]);
        const ring: AutoMovieVector3Tuple[] = sampleRowRing(
          c,
          crown.u,
          crown.v,
          half,
          labial,
          lingual,
          w,
        );
        for (const p of ring) {
          if (p[0] < xMin) xMin = p[0];
          if (p[0] > xMax) xMax = p[0];
        }
        return { c, half, labial, lingual, ring };
      },
    );
    crowns.push({ u: crown.u, v: crown.v, w, xMin, xMax, rows, tip });
  }

  return queries.map((q: IHumanTongueSupportQuery): number => {
    const middle: number = (q.from + q.to) / 2;
    let bound: number = Infinity;

    const consider = (y: number, z: number): void => {
      if (y >= q.from && y <= q.to) bound = Math.min(bound, z);
    };

    for (const crown of crowns) {
      if (crown.xMax < q.x || crown.xMin > q.x) continue;
      const hits: [number, number][] = [];
      for (const row of crown.rows) {
        quarterCrossingsAtX(
          row.c,
          crown.u,
          crown.v,
          row.half,
          row.labial,
          row.lingual,
          crown.w,
          q.x,
          hits,
        );
      }
      // Inter-row rulings between adjacent held rows and from last row to tip.
      for (let i: number = 0; i + 1 < crown.rows.length; ++i) {
        const rA: AutoMovieVector3Tuple[] = crown.rows[i]!.ring;
        const rB: AutoMovieVector3Tuple[] = crown.rows[i + 1]!.ring;
        for (let k: number = 0; k < rA.length; ++k) {
          const pA: AutoMovieVector3Tuple = rA[k]!;
          const pB: AutoMovieVector3Tuple = rB[k]!;
          const d: number = pB[0] - pA[0];
          if ((pA[0] - q.x) * (pB[0] - q.x) <= 0 && Math.abs(d) > 1e-12) {
            const lam: number = (q.x - pA[0]) / d;
            hits.push([
              pA[1] + lam * (pB[1] - pA[1]),
              pA[2] + lam * (pB[2] - pA[2]),
            ]);
          }
        }
      }
      const lastRing: AutoMovieVector3Tuple[] = crown.rows.at(-1)!.ring;
      for (const pA of lastRing) {
        const d: number = crown.tip[0] - pA[0];
        if ((pA[0] - q.x) * (crown.tip[0] - q.x) <= 0 && Math.abs(d) > 1e-12) {
          const lam: number = (q.x - pA[0]) / d;
          hits.push([
            pA[1] + lam * (crown.tip[1] - pA[1]),
            pA[2] + lam * (crown.tip[2] - pA[2]),
          ]);
        }
      }
      if (hits.length === 0) continue;
      for (const hit of hits) consider(hit[0], hit[1]);
      // Also check adjacent-row rulings' vertical span across the section's
      // middle so a tall slab between two sampled points is never missed.
      for (let i: number = 0; i + 1 < crown.rows.length; ++i) {
        const rA: AutoMovieVector3Tuple[] = crown.rows[i]!.ring;
        const rB: AutoMovieVector3Tuple[] = crown.rows[i + 1]!.ring;
        for (let k: number = 0; k < rA.length; ++k) {
          const pA: AutoMovieVector3Tuple = rA[k]!;
          const pB: AutoMovieVector3Tuple = rB[k]!;
          if ((pA[1] - middle) * (pB[1] - middle) > 0) continue;
          const dy: number = pB[1] - pA[1];
          if (Math.abs(dy) <= 1e-12) continue;
          const lam: number = (middle - pA[1]) / dy;
          const xm: number = pA[0] + lam * (pB[0] - pA[0]);
          const zm: number = pA[2] + lam * (pB[2] - pA[2]);
          if (Math.abs(xm - q.x) < 0.25) consider(middle, zm);
        }
      }
    }
    return bound;
  });
}

/**
 * Closed-form intersection of one conic quarter of a held crown section with
 * the sagittal plane `x = targetX`.
 *
 * A conic quarter with rational weight `w = rho / (1 - rho)` traces
 * `(N_u(t), N_v(t)) / D(t)` for `t in [0, 1]`, where `N_u, N_v, D` are
 * quadratic in `t`. The plane condition `c_x + a N_u(t)/D(t) + b N_v(t)/D(t) = targetX`
 * reduces to one quadratic `A t^2 + B t + C = 0`, giving every exact `(y, z)`
 * crossing without axis-aligned bounding-box phantom corners on rotated incisors.
 */
function quarterCrossingsAtX(
  c: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
  half: number,
  labial: number,
  lingual: number,
  w: number,
  targetX: number,
  out: [number, number][],
): void {
  const dx: number = targetX - c[0];
  const quarters: readonly [number, number][] = [
    [half, labial],
    [-half, labial],
    [-half, -lingual],
    [half, -lingual],
  ];
  for (const [eu, ev] of quarters) {
    const alpha: number = eu * u[0];
    const beta: number = ev * v[0];
    const A: number = (alpha + beta) * (1 - 2 * w) - dx * (2 - 2 * w);
    const B: number = alpha * (2 * w - 2) + beta * (2 * w) - dx * (2 * w - 2);
    const C: number = alpha - dx;
    const roots: number[] = [];
    if (Math.abs(A) < 1e-12) {
      if (Math.abs(B) > 1e-12) roots.push(-C / B);
    } else {
      const disc: number = B * B - 4 * A * C;
      if (disc >= -1e-12) {
        const s: number = Math.sqrt(Math.max(0, disc));
        roots.push((-B - s) / (2 * A), (-B + s) / (2 * A));
      }
    }
    for (const t of roots) {
      if (t < -1e-9 || t > 1 + 1e-9) continue;
      const tc: number = Math.max(0, Math.min(1, t));
      const sc: number = 1 - tc;
      const d: number = sc * sc + 2 * w * sc * tc + tc * tc;
      const fu: number = (sc * sc + 2 * w * sc * tc) / d;
      const fv: number = (2 * w * sc * tc + tc * tc) / d;
      out.push([
        c[1] + eu * fu * u[1] + ev * fv * v[1],
        c[2] + eu * fu * u[2] + ev * fv * v[2],
      ]);
    }
  }
}

/** Evaluate 16 evenly-spaced boundary points of a held conic row (4 per quarter). */
function sampleRowRing(
  c: AutoMovieVector3Tuple,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
  half: number,
  labial: number,
  lingual: number,
  w: number,
): AutoMovieVector3Tuple[] {
  const quarters: readonly [number, number][] = [
    [half, labial],
    [-half, labial],
    [-half, -lingual],
    [half, -lingual],
  ];
  const pts: AutoMovieVector3Tuple[] = [];
  for (const [eu, ev] of quarters) {
    for (let k: number = 0; k < 4; ++k) {
      const t: number = k / 4;
      const s: number = 1 - t;
      const d: number = s * s + 2 * w * s * t + t * t;
      const fu: number = (s * s + 2 * w * s * t) / d;
      const fv: number = (2 * w * s * t + t * t) / d;
      pts.push([
        c[0] + eu * fu * u[0] + ev * fv * v[0],
        c[1] + eu * fu * u[1] + ev * fv * v[1],
        c[2] + eu * fu * u[2] + ev * fv * v[2],
      ]);
    }
  }
  return pts;
}

/** Prepared crown data for exact sagittal slice queries. */
interface IPreparedCrown {
  u: AutoMovieVector3Tuple;
  v: AutoMovieVector3Tuple;
  w: number;
  xMin: number;
  xMax: number;
  rows: {
    c: AutoMovieVector3Tuple;
    half: number;
    labial: number;
    lingual: number;
    ring: AutoMovieVector3Tuple[];
  }[];
  tip: AutoMovieVector3Tuple;
}
