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
 * station, and the cervical point the head's landmark. The gonion's forward
 * place is set so the tongue's back stands where MetaHuman's root does in the
 * globe-stomion frame (`HUMAN_MOUTH_PRIOR_CAVITY.root`), and the jaw's centre
 * of rotation where MetaHuman's does in the same frame
 * (`HUMAN_MOUTH_PRIOR_JAW_CENTRE`).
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
  const stomion: readonly number[] = placed.point("stomion");
  const width: number = placed.point("cheilion")[2]!;
  if (!(width > 0)) throw new Error("mouth requires a cheilion on +Z");

  function normalizeZero(value: number): number {
    return value === 0 ? 0 : value;
  }

  function wrappedPhaseDistance(a: number, b: number): number {
    const twoPi: number = 2 * Math.PI;
    let delta: number = (a - b) % twoPi;
    if (delta > Math.PI) delta -= twoPi;
    else if (delta < -Math.PI) delta += twoPi;
    return Math.abs(delta);
  }

  /**
   * Verify that a warm-started Newton root stayed on the same surface branch
   * as `fallbackSeed` rather than jumping across a closed-surface sheet (for
   * example, from the face front onto the back of the head or a far crease).
   */
  function sameBranch(
    sample: IProjectedSample,
    fallbackSeed: readonly [number, number],
  ): boolean {
    return (
      Math.abs(sample.station - fallbackSeed[0]) <= 20 &&
      wrappedPhaseDistance(sample.phase, fallbackSeed[1]) <= Math.PI / 3
    );
  }

  /**
   * Solve the skin point at height `y` and lateral coordinate `z` via 2D
   * Newton on `surface.jet`, returning the exact implicit constant-`z` slope
   * `dx/dy = (x_s z_p - x_p z_s) / (y_s z_p - z_s y_p)` from the converged
   * 1-jet. Warm starts fall back automatically to `fallbackSeed` on any
   * non-convergent, singular, or off-branch step.
   */
  function solveProject(
    y: number,
    z: number,
    seed: readonly [number, number],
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
      if (Math.hypot(dy, dz) < 1e-10) {
        const dxdy: number =
          det !== 0 ? (j.u[0] * j.v[2] - j.v[0] * j.u[2]) / det : NaN;
        return {
          x: normalizeZero(j.p[0]),
          station: normalizeZero(s),
          phase: normalizeZero(p),
          dxdy: normalizeZero(dxdy),
        };
      }
      if (det === 0) return null;
      s -= (dy * j.v[2] - dz * j.v[1]) / det;
      p -= (j.u[1] * dz - j.u[2] * dy) / det;
    }
    return null;
  }

  function project(
    y: number,
    z: number,
    seed: readonly [number, number],
    fallbackSeed: readonly [number, number] = seed,
  ): IProjectedSample {
    const isWarm: boolean =
      seed[0] !== fallbackSeed[0] || seed[1] !== fallbackSeed[1];
    const primary: IProjectedSample | null = solveProject(y, z, seed);
    if (primary !== null && (!isWarm || sameBranch(primary, fallbackSeed)))
      return primary;
    if (isWarm) {
      const retry: IProjectedSample | null = solveProject(y, z, fallbackSeed);
      if (retry !== null) return retry;
    }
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
    for (let iter: number = 0; iter < 32 && b - a > 1e-9; ++iter) {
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
    return finalScore >= sense * best.sample.x ? candidate : best;
  }

  /**
   * Scan `[startY, endY]` at the exact original `step` with branch-guarded
   * linear warm-starting, then refine `[bestY - step, bestY + step]` via
   * strict 3-point stencil slope root-finding with automatic `golden` fallback
   * for boundaries, inflections, or multiple roots.
   */
  function findExtremum(
    z: number,
    startY: number,
    endY: number,
    step: number,
    fallbackSeed: readonly [number, number],
    sense: 1 | -1,
  ): IScanSample {
    let warmSeed: [number, number] = [fallbackSeed[0], fallbackSeed[1]];
    let prev1: IProjectedSample | null = null;
    let prev2: IProjectedSample | null = null;
    function sampleAt(y: number, useLinearPredictor: boolean): IProjectedSample {
      let guess: readonly [number, number] = warmSeed;
      if (useLinearPredictor && prev1 !== null && prev2 !== null) {
        const predicted: readonly [number, number] = [
          2 * prev1.station - prev2.station,
          2 * prev1.phase - prev2.phase,
        ];
        const linearHit: IProjectedSample | null = solveProject(
          y,
          z,
          predicted,
        );
        if (linearHit !== null && sameBranch(linearHit, fallbackSeed)) {
          prev2 = prev1;
          prev1 = linearHit;
          warmSeed = [linearHit.station, linearHit.phase];
          return linearHit;
        }
        guess = [prev1.station, prev1.phase];
      }
      const q: IProjectedSample = project(y, z, guess, fallbackSeed);
      if (useLinearPredictor) {
        prev2 = prev1;
        prev1 = q;
      } else {
        prev2 = null;
        prev1 = null;
      }
      warmSeed = [q.station, q.phase];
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
    const center: IScanSample = scanned[bestIdx]!;
    warmSeed = [center.sample.station, center.sample.phase];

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
          (y: number): IProjectedSample => sampleAt(y, false),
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
    warmSeed = [center.sample.station, center.sample.phase];
    const yOpt: number = golden(
      (y: number): number => sampleAt(y, false).x,
      bestY - step,
      bestY + step,
      sense,
    );
    return { y: normalizeZero(yOpt), sample: sampleAt(yOpt, false) };
  }

  // The valley at a lateral place, searched about a neighbour's height.
  function valleyAt(
    z: number,
    near: number,
    seed: readonly [number, number],
  ): IHumanMouthValleyRow {
    const found: IScanSample = findExtremum(
      z,
      near - params.valleyReachMm,
      near + params.valleyReachMm,
      0.2,
      seed,
      -1,
    );
    return {
      z,
      y: found.y,
      x: found.sample.x,
      station: found.sample.station,
      phase: found.sample.phase,
    };
  }

  const valley: IHumanMouthValleyRow[] = [];
  let near: number = stomion[1]!;
  let seed: readonly [number, number] = seedOf(stomion[1]!, 0);
  for (let k: number = 0; k <= params.contactSamples; ++k) {
    const row: IHumanMouthValleyRow = valleyAt(
      (width * k) / params.contactSamples,
      near,
      seed,
    );
    valley.push(row);
    near = row.y;
    seed = [row.station, row.phase];
  }
  const middle: IHumanMouthValleyRow = valley[0]!;
  function contact(u: number): number {
    const f: number = Math.min(1, Math.abs(u)) * params.contactSamples;
    const i: number = Math.min(params.contactSamples - 1, Math.floor(f));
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
  );
  const labrale: number = labraleResult.y;
  const labraleX: number = labraleResult.sample.x;

  let frontWarm: {
    y: number;
    z: number;
    station: number;
    phase: number;
  } | null = null;
  function front(y: number, z: number): number {
    if (z === 0) {
      if (y === middle.y) return middle.x;
      if (y === labrale) return labraleX;
    }
    const fallback: [number, number] = seedOf(y, z);
    const useWarm: boolean =
      frontWarm !== null &&
      Math.hypot(y - frontWarm.y, z - frontWarm.z) <= 6;
    const q: IProjectedSample = project(
      y,
      z,
      useWarm ? [frontWarm!.station, frontWarm!.phase] : fallback,
      fallback,
    );
    frontWarm = { y, z, station: q.station, phase: q.phase };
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

  // The tongue's root and the jaw's centre in the globe-stomion frame, `(x,
  // y)` in the midsagittal plane.
  const globe: readonly number[] = placed.point("globe");
  const e: [number, number] = [middle.x - globe[0]!, middle.y - globe[1]!];
  const [a, b]: readonly [number, number] = HUMAN_MOUTH_PRIOR_CAVITY.root;
  const root: number = middle.x + a * e[0] - b * e[1];
  const [ja, jb]: readonly [number, number] = HUMAN_MOUTH_PRIOR_JAW_CENTRE;
  const jaw: [number, number] = [
    middle.x + ja * e[0] - jb * e[1],
    middle.y + ja * e[1] + jb * e[0],
  ];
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
      gonion: root - HUMAN_MOUTH_PRIOR_MUCOSA,
      jaw,
      contact,
      front,
    },
    valley,
  };
}

interface IProjectedSample {
  readonly x: number;
  readonly station: number;
  readonly phase: number;
  readonly dxdy: number;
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
