import type {
  IAutoMovieHumanMouthConstruction,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CAVITY } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CAVITY";
import { HUMAN_MOUTH_PRIOR_JAW_CENTRE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_JAW_CENTRE";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import type { IHumanMouthConstructionParams } from "./IHumanMouthConstructionParams";
import type { IHumanMouthPlacement } from "./IHumanMouthPlacement";
import type { IHumanMouthValleyRow } from "./IHumanMouthValleyRow";

/**
 * Read the mouth's inputs from the host skin the lips lie on.
 *
 * The lips' contact line is the skin's valley between them: at each lateral
 * place, the height where the skin lies furthest back, found by a scan and
 * derivative-guided refinement (with golden-section fallback) on the host
 * surface. Labrale superius is the upper lip's most forward midline point
 * between it and the subnasale; the menton is the host's median front at its
 * station, and the cervical point the head's landmark. Register measured
 * mandibular offsets at the resolved contact valley. Each missing observation
 * uses its own provisional estimate in the globe-to-stomion frame.
 *
 * @param placed The head's landmarks and host chart.
 * @param surface The host's surface, station mm and phase radians.
 * @param params The construction's parameters.
 * @returns The inputs, and the valley from the midline to the cheilion.
 */
export function readHumanMouthInputs(
  placed: IHumanMouthPlacement,
  surface: IAutoMovieSolidSurface,
  params: IHumanMouthConstructionParams,
): {
  inputs: IAutoMovieHumanMouthConstruction.IInputs;
  valley: IHumanMouthValleyRow[];
} {
  // Each interval emits one row after the centre. Reject non-advancing or
  // fractional loops before consulting the host or its projection solver.
  if (
    !Number.isInteger(params.contactSamples) ||
    params.contactSamples < 1 ||
    params.contactSamples + 1 > 0xffff_ffff
  )
    throw new RangeError("mouth contactSamples must be a positive integer");
  if (!(params.valleyReachMm > 0 && Number.isFinite(params.valleyReachMm)))
    throw new RangeError("mouth valleyReachMm must be finite and positive");
  if (!Number.isFinite(params.mentonStationMm))
    throw new RangeError("mouth mentonStationMm must be finite");
  const { jawOffsetMm, gonionOffsetMm }: IHumanMouthConstructionParams = params;
  if (
    jawOffsetMm !== undefined &&
    (!Number.isFinite(jawOffsetMm[0]) || !Number.isFinite(jawOffsetMm[1]))
  )
    throw new RangeError("mouth jawOffsetMm requires two finite distances");
  if (gonionOffsetMm !== undefined && !Number.isFinite(gonionOffsetMm))
    throw new RangeError("mouth gonionOffsetMm must be finite");
  const stomion: readonly number[] = placed.point("stomion");
  const width: number = placed.point("cheilion")[2]!;
  if (!(width > 0 && Number.isFinite(width)))
    throw new Error("mouth requires a finite cheilion on +Z");

  function normalizeZero(value: number): number {
    return value === 0 ? 0 : value;
  }

  /**
   * Verify that a warm-started Newton root stayed on the same smooth surface
   * branch as the continuation anchor without relying on model-scale magic
   * thresholds:
   * - Jacobian sign preservation (`sample.det * refDet > 0`): by the Implicit
   *   Function Theorem, `(s, p) -> (y, z)` cannot cross a silhouette fold (for
   *   example from the face front onto the back of the head or an inverted
   *   overhang) without `det` vanishing and reversing sign.
   * - Open forward hemisphere (`Math.cos(sample.phase - localSeedPhase) > 0`):
   *   requires `|wrap(phase - localSeedPhase)| < pi / 2` around `seedOf(y, z)`,
   *   rejecting full-half-turn wrap jumps onto an antipodal same-sign sheet.
   * - Step-proportional continuation bound (`|s - sPred| <= max(|ds|, step)`):
   *   requires the nonlinear station correction from the exact first-order
   *   tangent predictor `sPred` not to exceed the continuation step itself,
   *   scaling linearly with model size and scan spacing.
   *
   * Limitation: two distinct same-orientation folds both inside the open
   * forward hemisphere and within one continuation step of `sPred` cannot be
   * distinguished by local first-order checks alone; any failure falls back
   * directly to solving from the un-warmed `fallbackSeed`.
   */
  function sameBranch(
    sample: IProjectedSample,
    refDet: number,
    localSeedPhase: number,
    sPred: number,
    dsPred: number,
    stepNorm: number,
  ): boolean {
    if (!(sample.det * refDet > 0)) return false;
    if (!(Math.cos(sample.phase - localSeedPhase) > 0)) return false;
    const stepBound: number = Math.max(Math.abs(dsPred), stepNorm);
    return Math.abs(sample.station - sPred) <= stepBound;
  }

  /**
   * Solve the skin point at height `y` and lateral coordinate `z` via 2D
   * safeguarded Chebyshev 2-jet Newton on `surface.jet`, returning the exact
   * implicit constant-`z` slope `dx/dy` and inverse Jacobian partials.
   *
   * When `coarseScan` is true (used only during the coarse 0.2 mm bracket
   * scan before polishing the winning 3-point stencil to `1e-10 mm`), accepts
   * a cubically accurate `O(resid^3)` 2nd-order Taylor corrected projection
   * whenever `hypot(dy, dz) < 1e-3 mm` so smooth scan points resolve in a
   * single `surface.jet` evaluation.
   */
  function solveProject(
    y: number,
    z: number,
    seed: readonly [number, number],
    coarseScan: boolean = false,
  ): IProjectedSample | null {
    let s: number = seed[0];
    let p: number = seed[1];
    for (let i: number = 0; i < 40; ++i) {
      const sampled: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
        s,
        p,
      );
      if (!sampled.success) return null;
      const j: IAutoMovieSolidSurface.IJet = sampled.value;
      const dy: number = j.p[1] - y;
      const dz: number = j.p[2] - z;
      const det: number = j.u[1] * j.v[2] - j.u[2] * j.v[1];
      const resid: number = Math.hypot(dy, dz);
      if (resid < 1e-10) {
        const dxdy: number =
          det !== 0 ? (j.u[0] * j.v[2] - j.v[0] * j.u[2]) / det : NaN;
        const dsdy: number = det !== 0 ? j.v[2] / det : NaN;
        const dsdz: number = det !== 0 ? -j.v[1] / det : NaN;
        const dpdy: number = det !== 0 ? -j.u[2] / det : NaN;
        const dpdz: number = det !== 0 ? j.u[1] / det : NaN;
        return {
          exact: true,
          x: normalizeZero(j.p[0]),
          station: normalizeZero(s),
          phase: normalizeZero(p),
          dxdy: normalizeZero(dxdy),
          det,
          dsdy,
          dsdz,
          dpdy,
          dpdz,
          uu1: j.uu[1],
          uu2: j.uu[2],
          uv1: j.uv[1],
          uv2: j.uv[2],
          vv1: j.vv[1],
          vv2: j.vv[2],
        };
      }
      if (det === 0) return null;
      const ds1: number = -(dy * j.v[2] - dz * j.v[1]) / det;
      const dp1: number = -(j.u[1] * dz - j.u[2] * dy) / det;
      let ds: number = ds1;
      let dp: number = dp1;
      const hy: number =
        j.uu[1] * ds1 * ds1 + 2 * j.uv[1] * ds1 * dp1 + j.vv[1] * dp1 * dp1;
      const hz: number =
        j.uu[2] * ds1 * ds1 + 2 * j.uv[2] * ds1 * dp1 + j.vv[2] * dp1 * dp1;
      const ds2: number = (-0.5 * (hy * j.v[2] - hz * j.v[1])) / det;
      const dp2: number = (-0.5 * (j.u[1] * hz - j.u[2] * hy)) / det;
      if (
        Number.isFinite(ds2) &&
        Number.isFinite(dp2) &&
        Math.hypot(ds2, dp2) <= 0.5 * Math.hypot(ds1, dp1)
      ) {
        ds = ds1 + ds2;
        dp = dp1 + dp2;
      }
      if (
        coarseScan &&
        resid < 1e-3 &&
        Number.isFinite(ds) &&
        Number.isFinite(dp)
      ) {
        const xEst: number =
          j.p[0] +
          j.u[0] * ds +
          j.v[0] * dp +
          0.5 *
            (j.uu[0] * ds * ds + 2 * j.uv[0] * ds * dp + j.vv[0] * dp * dp);
        const dxdy: number = (j.u[0] * j.v[2] - j.v[0] * j.u[2]) / det;
        return {
          exact: false,
          x: normalizeZero(xEst),
          station: normalizeZero(s + ds),
          phase: normalizeZero(p + dp),
          dxdy: normalizeZero(dxdy),
          det,
          dsdy: j.v[2] / det,
          dsdz: -j.v[1] / det,
          dpdy: -j.u[2] / det,
          dpdz: j.u[1] / det,
          uu1: j.uu[1],
          uu2: j.uu[2],
          uv1: j.uv[1],
          uv2: j.uv[2],
          vv1: j.vv[1],
          vv2: j.vv[2],
        };
      }
      s += ds;
      p += dp;
    }
    return null;
  }

  function projectFromSeed(
    y: number,
    z: number,
    fallbackSeed: readonly [number, number],
  ): IProjectedSample {
    const solved: IProjectedSample | null = solveProject(y, z, fallbackSeed);
    if (solved !== null) return solved;
    // Preserve exact error diagnostics when the surface itself refused a point.
    const check: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
      fallbackSeed[0],
      fallbackSeed[1],
    );
    if (!check.success)
      throw new Error(
        `mouth host sample failed at (${fallbackSeed[0]}, ${fallbackSeed[1]}): ${check.errors.map((e: { readonly reason: string }): string => e.reason).join("; ")}`,
      );
    throw new Error(`mouth found no host point at height ${y} and side ${z}`);
  }

  function projectContinued(
    y: number,
    z: number,
    anchor: IContinuationAnchor,
    fallbackSeed: readonly [number, number],
    localSeedPhase: number,
    prevAnchor: IContinuationAnchor | null = null,
    coarseScan: boolean = false,
  ): IProjectedSample {
    const dy: number = y - anchor.y;
    const dz: number = z - anchor.z;
    const stepNorm: number = Math.hypot(dy, dz);
    const cur: IProjectedSample = anchor.sample;
    const ds1: number =
      Number.isFinite(cur.dsdy) && Number.isFinite(cur.dsdz)
        ? cur.dsdy * dy + cur.dsdz * dz
        : 0;
    const dp1: number =
      Number.isFinite(cur.dpdy) && Number.isFinite(cur.dpdz)
        ? cur.dpdy * dy + cur.dpdz * dz
        : 0;
    const linearSPred: number = cur.station + ds1;
    const linearPPred: number = cur.phase + dp1;

    // Second-order Taylor predictor using the converged anchor's exact 2-jet
    // curvature (zero extra surface evaluations): cancels O(h^2) residual so
    // Newton converges in 1-2 evaluations instead of 3 on curved scans.
    let sPred: number = linearSPred;
    let pPred: number = linearPPred;
    if (
      Number.isFinite(cur.dsdy) &&
      Number.isFinite(cur.dsdz) &&
      Number.isFinite(cur.dpdy) &&
      Number.isFinite(cur.dpdz)
    ) {
      const hy: number =
        cur.uu1 * ds1 * ds1 + 2 * cur.uv1 * ds1 * dp1 + cur.vv1 * dp1 * dp1;
      const hz: number =
        cur.uu2 * ds1 * ds1 + 2 * cur.uv2 * ds1 * dp1 + cur.vv2 * dp1 * dp1;
      const ds2: number = -0.5 * (cur.dsdy * hy + cur.dsdz * hz);
      const dp2: number = -0.5 * (cur.dpdy * hy + cur.dpdz * hz);
      const stepBound: number = Math.max(Math.abs(ds1), stepNorm);
      if (
        Number.isFinite(ds2) &&
        Number.isFinite(dp2) &&
        Math.abs(ds2) <= stepBound
      ) {
        sPred = linearSPred + ds2;
        pPred = linearPPred + dp2;
      }
    }

    // Along a constant-z scan line with two consecutive converged samples,
    // cubic Hermite extrapolation is exact for cubic loft spans (O(h^4) error),
    // reducing smooth-span Newton checks to 1-2 surface.jet calls.
    if (
      prevAnchor !== null &&
      dz === 0 &&
      prevAnchor.z === anchor.z &&
      Math.abs(anchor.y - prevAnchor.y) > 1e-9
    ) {
      const h: number = anchor.y - prevAnchor.y;
      if (Math.abs(dy) <= 2 * Math.abs(h)) {
        const prev: IProjectedSample = prevAnchor.sample;
        if (
          Number.isFinite(prev.dsdy) &&
          Number.isFinite(prev.dpdy) &&
          Number.isFinite(cur.dsdy) &&
          Number.isFinite(cur.dpdy)
        ) {
          const t: number = (y - prevAnchor.y) / h;
          const t2: number = t * t;
          const t3: number = t2 * t;
          const h00: number = 2 * t3 - 3 * t2 + 1;
          const h10: number = t3 - 2 * t2 + t;
          const h01: number = -2 * t3 + 3 * t2;
          const h11: number = t3 - t2;
          const hermiteS: number =
            h00 * prev.station +
            h10 * h * prev.dsdy +
            h01 * cur.station +
            h11 * h * cur.dsdy;
          const hermiteP: number =
            h00 * prev.phase +
            h10 * h * prev.dpdy +
            h01 * cur.phase +
            h11 * h * cur.dpdy;
          const stepBound: number = Math.max(Math.abs(ds1), stepNorm);
          if (
            Number.isFinite(hermiteS) &&
            Number.isFinite(hermiteP) &&
            Math.abs(hermiteS - linearSPred) <= stepBound
          ) {
            sPred = hermiteS;
            pPred = hermiteP;
          }
        }
      }
    }

    const primary: IProjectedSample | null = solveProject(
      y,
      z,
      [sPred, pPred],
      coarseScan,
    );
    if (
      primary !== null &&
      sameBranch(
        primary,
        cur.det,
        localSeedPhase,
        linearSPred,
        ds1,
        stepNorm,
      )
    )
      return primary;
    return projectFromSeed(y, z, fallbackSeed);
  }

  function seedOf(y: number, z: number): [number, number] {
    const c: ReturnType<IHumanMouthPlacement["chart"]> = placed.chart([
      stomion[0]!,
      y,
      z,
    ]);
    return [c.station, Math.atan2(c.v, c.u)];
  }

  /**
   * Refine a strict opposite-sign extremum bracket `[low.y, high.y]` where
   * `sense * dx/dy` transitions strictly from positive (`fa > 0`) to negative
   * (`fb < 0`) using safeguarded Illinois secant-bisection to `1e-9 mm`
   * (modeled on SciPy `brentq.c` strict bracket discipline). Returns `null` on
   * any zero-slope, non-finite, or non-unimodal multi-root signature so the
   * caller falls back to `golden`.
   */
  function refineSlopeRoot(
    evaluate: (y: number) => IProjectedSample,
    low: IScanSample,
    high: IScanSample,
    sense: 1 | -1,
  ): IScanSample | null {
    let a: number = low.y;
    let b: number = high.y;
    let fa: number = sense * low.sample.dxdy;
    let fb: number = sense * high.sample.dxdy;
    if (!Number.isFinite(fa) || !Number.isFinite(fb) || !(fa > 0 && fb < 0))
      return null;
    const floorScore: number = Math.min(
      sense * low.sample.x,
      sense * high.sample.x,
    );
    let best: IScanSample =
      sense * low.sample.x >= sense * high.sample.x ? low : high;
    let side: -1 | 0 | 1 = 0;
    for (let iter: number = 0; iter < 40 && b - a > 1e-10; ++iter) {
      let next: number = (a + b) / 2;
      if (iter % 4 !== 3 && fb !== fa) {
        const secant: number = b - (fb * (b - a)) / (fb - fa);
        const margin: number = 0.05 * (b - a);
        if (secant > a + margin && secant < b - margin) next = secant;
      }
      const sample: IProjectedSample = evaluate(next);
      if (!Number.isFinite(sample.dxdy)) return null;
      const curScore: number = sense * sample.x;
      if (curScore < floorScore - 1e-9) return null;
      const cur: IScanSample = { y: normalizeZero(next), sample };
      if (curScore > sense * best.sample.x) best = cur;
      const fm: number = sense * sample.dxdy;
      if (Math.abs(fm) <= 1e-12) return cur;
      if (fm > 0) {
        a = next;
        fa = fm;
        if (side === -1) fb *= 0.5;
        side = -1;
      } else {
        b = next;
        fb = fm;
        if (side === 1) fa *= 0.5;
        side = 1;
      }
    }
    const mid: number = (a + b) / 2;
    const finalSample: IProjectedSample = evaluate(mid);
    const finalScore: number = sense * finalSample.x;
    if (finalScore < floorScore - 1e-9) return null;
    const candidate: IScanSample = {
      y: normalizeZero(mid),
      sample: finalSample,
    };
    if (
      Number.isFinite(finalSample.dxdy) &&
      Math.abs(finalSample.dxdy) <= Math.abs(best.sample.dxdy) &&
      finalScore >= sense * best.sample.x - 1e-12
    )
      return candidate;
    return finalScore >= sense * best.sample.x ? candidate : best;
  }

  /**
   * Scan `[startY, endY]` at the exact original `step` with Implicit Function
   * Theorem tangent continuation guarded by `sameBranch`, then refine
   * `[bestY - step, bestY + step]` via strict 3-point stencil slope
   * root-finding with automatic `golden` fallback for boundaries, inflections,
   * or multiple roots.
   */
  function findExtremum(
    z: number,
    startY: number,
    endY: number,
    step: number,
    fallbackSeed: readonly [number, number],
    sense: 1 | -1,
    initialStartSample: IProjectedSample | null = null,
  ): IScanSample {
    let prevAnchor: IContinuationAnchor | null = null;
    let anchor: IContinuationAnchor | null = null;
    function sampleAt(
      y: number,
      coarseScan: boolean = false,
    ): IProjectedSample {
      if (
        anchor === null &&
        initialStartSample !== null &&
        y === startY
      ) {
        anchor = { y, z, sample: initialStartSample };
        return initialStartSample;
      }
      const q: IProjectedSample =
        anchor === null
          ? projectFromSeed(y, z, fallbackSeed)
          : projectContinued(
              y,
              z,
              anchor,
              fallbackSeed,
              seedOf(y, z)[1],
              prevAnchor,
              coarseScan,
            );
      prevAnchor = anchor;
      anchor = { y, z, sample: q };
      return q;
    }

    const scanned: IScanSample[] = [];
    let bestIdx: number = 0;
    let bestScore: number = -Infinity;
    for (let y: number = startY; y <= endY; y += step) {
      const sample: IProjectedSample = sampleAt(y, true);
      const idx: number = scanned.length;
      scanned.push({ y: normalizeZero(y), sample });
      const score: number = sense * sample.x;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }
    const polished: Uint8Array = new Uint8Array(scanned.length);
    function polishIndex(idx: number): void {
      const entry: IScanSample | undefined = scanned[idx];
      // The coarse pass accepts both converged jets and Taylor estimates.
      // Only the estimates need a fresh evaluation at the corrected position.
      if (entry === undefined || entry.sample.exact || polished[idx] === 1) return;
      polished[idx] = 1;
      const exact: IProjectedSample | null = solveProject(
        entry.y,
        z,
        [entry.sample.station, entry.sample.phase],
        false,
      );
      if (exact !== null) {
        scanned[idx] = { y: entry.y, sample: exact };
      }
    }
    // Polish the winning 3-point stencil to exact 1e-10 mm before slope
    // root-finding (re-polishing the new neighbor if polishing shifts bestIdx).
    polishIndex(bestIdx - 1);
    polishIndex(bestIdx);
    polishIndex(bestIdx + 1);
    for (let pass: number = 0; pass < 2; ++pass) {
      let updated: number = bestIdx;
      let updatedScore: number = sense * scanned[bestIdx]!.sample.x;
      for (const candidateIdx of [bestIdx - 1, bestIdx + 1]) {
        if (candidateIdx < 0 || candidateIdx >= scanned.length) continue;
        const sVal: number = sense * scanned[candidateIdx]!.sample.x;
        if (sVal > updatedScore) {
          updatedScore = sVal;
          updated = candidateIdx;
        }
      }
      bestIdx = updated;
      bestScore = updatedScore;
      polishIndex(bestIdx - 1);
      polishIndex(bestIdx + 1);
    }
    const center: IScanSample = scanned[bestIdx]!;
    prevAnchor =
      bestIdx > 0
        ? { y: scanned[bestIdx - 1]!.y, z, sample: scanned[bestIdx - 1]!.sample }
        : null;
    anchor = { y: center.y, z, sample: center.sample };

    if (bestIdx > 0 && bestIdx + 1 < scanned.length) {
      const left: IScanSample = scanned[bestIdx - 1]!;
      const right: IScanSample = scanned[bestIdx + 1]!;
      const sl: number = sense * left.sample.dxdy;
      const sc: number = sense * center.sample.dxdy;
      const sr: number = sense * right.sample.dxdy;
      if (
        Number.isFinite(sl) &&
        Number.isFinite(sc) &&
        Number.isFinite(sr) &&
        sl > 0 &&
        sr < 0
      ) {
        if (sc === 0) return center;
        const bracketLow: IScanSample = sc < 0 ? left : center;
        const bracketHigh: IScanSample = sc < 0 ? center : right;
        const refined: IScanSample | null = refineSlopeRoot(
          (y: number): IProjectedSample => sampleAt(y),
          bracketLow,
          bracketHigh,
          sense,
        );
        if (
          refined !== null &&
          sense * refined.sample.x >= bestScore - 1e-12
        )
          return refined;
      }
    }

    // Fallback to exact golden-section search on `[bestY - step, bestY + step]`
    // whenever `bestIdx` lies on a boundary, has non-finite slope, or exhibits
    // a multiple-root / non-unimodal stencil.
    const bestY: number = center.y;
    prevAnchor = null;
    anchor = { y: center.y, z, sample: center.sample };
    const yOpt: number = golden(
      (y: number): number => sampleAt(y).x,
      bestY - step,
      bestY + step,
      sense,
    );
    return { y: normalizeZero(yOpt), sample: sampleAt(yOpt) };
  }

  // The valley at a lateral place, searched about a neighbour's height.
  function valleyAt(
    z: number,
    near: number,
    seed: readonly [number, number],
  ): { readonly row: IHumanMouthValleyRow; readonly sample: IProjectedSample } {
    const found: IScanSample = findExtremum(
      z,
      near - params.valleyReachMm,
      near + params.valleyReachMm,
      0.2,
      seed,
      -1,
    );
    return {
      row: {
        z,
        y: found.y,
        x: found.sample.x,
        station: found.sample.station,
        phase: found.sample.phase,
      },
      sample: found.sample,
    };
  }

  const valley: IHumanMouthValleyRow[] = [];
  let middleSample: IProjectedSample | null = null;
  let near: number = stomion[1]!;
  let seed: readonly [number, number] = seedOf(stomion[1]!, 0);
  for (let k: number = 0; k <= params.contactSamples; ++k) {
    const found: {
      readonly row: IHumanMouthValleyRow;
      readonly sample: IProjectedSample;
    } = valleyAt(
      (width * k) / params.contactSamples,
      near,
      seed,
    );
    if (k === 0) middleSample = found.sample;
    valley.push(found.row);
    near = found.row.y;
    seed = [found.row.station, found.row.phase];
  }
  const middle: IHumanMouthValleyRow = valley[0]!;
  const contactSamples: number = params.contactSamples;
  const lastContactIndex: number = contactSamples - 1;
  function contact(u: number): number {
    const f: number = Math.min(1, Math.abs(u)) * contactSamples;
    const i: number = Math.min(lastContactIndex, Math.floor(f));
    const t: number = f - i;
    return valley[i]!.y * (1 - t) + valley[i + 1]!.y * t;
  }

  // Labrale superius: the upper lip's most forward midline point between
  // the stomion and the subnasale, scanned and then refined.
  const midline: readonly [number, number] = [middle.station, middle.phase];
  const subnasale: number = placed.point("subnasale")[1]!;
  const labraleResult: IScanSample = findExtremum(
    0,
    middle.y,
    subnasale,
    0.25,
    midline,
    1,
    middleSample,
  );
  const labrale: number = labraleResult.y;
  const labraleX: number = labraleResult.sample.x;

  let frontAnchor: IContinuationAnchor | null = null;
  function front(y: number, z: number): number {
    if (z === 0) {
      if (y === middle.y) return middle.x;
      if (y === labrale) return labraleX;
    }
    const fallback: [number, number] = seedOf(y, z);
    const q: IProjectedSample =
      frontAnchor === null
        ? projectFromSeed(y, z, fallback)
        : projectContinued(y, z, frontAnchor, fallback, fallback[1]);
    frontAnchor = { y, z, sample: q };
    return q.x;
  }

  let chin: readonly number[];
  if (surface.point !== undefined) {
    const chinSample: ReturnType<
      NonNullable<IAutoMovieSolidSurface["point"]>
    > = surface.point(params.mentonStationMm, 0);
    if (!chinSample.success)
      throw new Error(
        `mouth chin sample failed: ${chinSample.errors.map((e: { readonly reason: string }): string => e.reason).join("; ")}`,
      );
    chin = chinSample.value;
  } else {
    const chinSample: ReturnType<IAutoMovieSolidSurface["jet"]> = surface.jet(
      params.mentonStationMm,
      0,
    );
    if (!chinSample.success)
      throw new Error(
        `mouth chin sample failed: ${chinSample.errors.map((e: { readonly reason: string }): string => e.reason).join("; ")}`,
      );
    chin = chinSample.value.p;
  }
  const cervical: readonly number[] = placed.point("cervical");

  // The two projections are independent. Share the orbital reading only
  // when at least one of the estimates actually consumes it.
  let dx: number = 0;
  let dy: number = 0;
  if (jawOffsetMm === undefined || gonionOffsetMm === undefined) {
    const globe: readonly number[] = placed.point("globe");
    dx = middle.x - globe[0]!;
    dy = middle.y - globe[1]!;
  }
  let gonion: number;
  if (gonionOffsetMm === undefined) {
    const [a, b]: readonly [number, number] = HUMAN_MOUTH_PRIOR_CAVITY.root;
    gonion = middle.x + a * dx - b * dy - HUMAN_MOUTH_PRIOR_MUCOSA;
  } else gonion = middle.x + gonionOffsetMm;
  let jaw: [number, number];
  if (jawOffsetMm === undefined) {
    const [a, b]: readonly [number, number] = HUMAN_MOUTH_PRIOR_JAW_CENTRE;
    jaw = [middle.x + a * dx - b * dy, middle.y + a * dy + b * dx];
  } else jaw = [middle.x + jawOffsetMm[0], middle.y + jawOffsetMm[1]];
  if (!Number.isFinite(gonion) || !Number.isFinite(jaw[0]) || !Number.isFinite(jaw[1]))
    throw new RangeError("mouth mandibular coordinates must be finite");
  return {
    inputs: {
      stomion: middle.y,
      width,
      upper: labrale - middle.y,
      lower: middle.y - placed.point("labraleInferius")[1]!,
      gap: 0,
      subnasale,
      menton: [chin[0]!, chin[1]!],
      cervical: [cervical[0]!, cervical[1]!],
      sex: params.sex,
      gonion,
      jaw,
      contact,
      front,
    },
    valley,
  };
}

interface IProjectedSample {
  readonly exact: boolean;
  readonly x: number;
  readonly station: number;
  readonly phase: number;
  readonly dxdy: number;
  readonly det: number;
  readonly dsdy: number;
  readonly dsdz: number;
  readonly dpdy: number;
  readonly dpdz: number;
  readonly uu1: number;
  readonly uu2: number;
  readonly uv1: number;
  readonly uv2: number;
  readonly vv1: number;
  readonly vv2: number;
}

interface IContinuationAnchor {
  readonly y: number;
  readonly z: number;
  readonly sample: IProjectedSample;
}

interface IScanSample {
  readonly y: number;
  readonly sample: IProjectedSample;
}

/**
 * The argument of a unimodal function's extreme on an interval by
 * golden-section search to a nanometre: its least value for `sense = -1`,
 * its greatest for `sense = 1`.
 */
function golden(
  f: (x: number) => number,
  low: number,
  high: number,
  sense: 1 | -1,
): number {
  const r: number = (Math.sqrt(5) - 1) / 2;
  let a: number = low;
  let b: number = high;
  let c: number = b - r * (b - a);
  let d: number = a + r * (b - a);
  let fc: number = sense * f(c);
  let fd: number = sense * f(d);
  while (b - a > 1e-6) {
    if (fc > fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - r * (b - a);
      fc = sense * f(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + r * (b - a);
      fd = sense * f(d);
    }
  }
  return (a + b) / 2;
}
