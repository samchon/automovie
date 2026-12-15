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

  /**
   * Solve the skin point at height `y` and lateral coordinate `z` via 2D
   * Newton on `surface.jet`, returning the exact implicit constant-`z` slope
   * `dx/dy = (x_s z_p - x_p z_s) / (y_s z_p - z_s y_p)` from the converged
   * 1-jet. Warm starts fall back automatically to `fallbackSeed` on any
   * non-convergent or singular step.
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
        return { x: j.p[0], station: s, phase: p, dxdy };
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
    const primary: IProjectedSample | null = solveProject(y, z, seed);
    if (primary !== null) return primary;
    if (seed[0] !== fallbackSeed[0] || seed[1] !== fallbackSeed[1]) {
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
   * Refine a smooth extremum bracket `[a, b]` where `dx/dy` changes sign
   * (negative to positive for `sense = -1`, positive to negative for
   * `sense = 1`) using safeguarded Illinois secant-bisection to `1e-9 mm`.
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
    if (!Number.isFinite(fa) || !Number.isFinite(fb) || fa * fb > 0)
      return null;
    let best: IScanSample =
      sense * low.sample.x >= sense * high.sample.x ? low : high;
    if (fa === 0) return low;
    if (fb === 0) return high;
    let side: number = 0;
    for (let iter: number = 0; iter < 32 && b - a > 1e-9; ++iter) {
      let next: number = (a + b) / 2;
      if (fb !== fa) {
        const secant: number = b - (fb * (b - a)) / (fb - fa);
        const margin: number = 0.05 * (b - a);
        if (secant > a + margin && secant < b - margin) next = secant;
      }
      const sample: IProjectedSample = evaluate(next);
      if (!Number.isFinite(sample.dxdy)) return null;
      const cur: IScanSample = { y: next, sample };
      if (sense * sample.x > sense * best.sample.x) best = cur;
      const fm: number = sense * sample.dxdy;
      if (Math.abs(fm) <= 1e-12) return cur;
      if ((fa > 0 && fm > 0) || (fa < 0 && fm < 0)) {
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
    const candidate: IScanSample = { y: mid, sample: finalSample };
    return sense * candidate.sample.x >= sense * best.sample.x
      ? candidate
      : best;
  }

  /** Scan `[startY, endY]` with warm-started projection and derivative root refinement. */
  function findExtremum(
    z: number,
    startY: number,
    endY: number,
    coarseStep: number,
    fineStep: number,
    fallbackSeed: readonly [number, number],
    sense: 1 | -1,
  ): IScanSample {
    let warmSeed: [number, number] = [fallbackSeed[0], fallbackSeed[1]];
    function sampleAt(y: number): IProjectedSample {
      const q: IProjectedSample = project(y, z, warmSeed, fallbackSeed);
      warmSeed = [q.station, q.phase];
      return q;
    }

    const coarse: IScanSample[] = [];
    for (let y: number = startY; y <= endY + 1e-9; y += coarseStep) {
      const clamped: number = Math.min(y, endY);
      coarse.push({ y: clamped, sample: sampleAt(clamped) });
      if (clamped >= endY) break;
    }
    if (coarse.length > 0 && coarse[coarse.length - 1]!.y < endY - 1e-9) {
      coarse.push({ y: endY, sample: sampleAt(endY) });
    }

    let bestRoot: IScanSample | null = null;
    for (let i: number = 0; i + 1 < coarse.length; ++i) {
      const a: IScanSample = coarse[i]!;
      const b: IScanSample = coarse[i + 1]!;
      const sa: number = sense * a.sample.dxdy;
      const sb: number = sense * b.sample.dxdy;
      if (Number.isFinite(sa) && Number.isFinite(sb) && sa >= 0 && sb <= 0) {
        const refined: IScanSample | null = refineSlopeRoot(
          sampleAt,
          a,
          b,
          sense,
        );
        if (
          refined !== null &&
          (bestRoot === null || sense * refined.sample.x > sense * bestRoot.sample.x)
        ) {
          bestRoot = refined;
        }
      }
    }
    if (bestRoot !== null) {
      // Confirm no coarse boundary point strictly beats the interior stationary point.
      let beatsAll: boolean = true;
      for (const entry of coarse) {
        if (sense * entry.sample.x > sense * bestRoot.sample.x + 1e-9) {
          beatsAll = false;
          break;
        }
      }
      if (beatsAll) return bestRoot;
    }

    // Fallback to fine scan + golden-section search (warm-started) if no clean
    // interior derivative root won over the coarse scan.
    let bestY: number = startY;
    let bestScore: number = -Infinity;
    for (let y: number = startY; y <= endY; y += fineStep) {
      const score: number = sense * sampleAt(y).x;
      if (score > bestScore) {
        bestScore = score;
        bestY = y;
      }
    }
    const yOpt: number = golden(
      (y: number): number => sampleAt(y).x,
      bestY - fineStep,
      bestY + fineStep,
      sense,
    );
    return { y: yOpt, sample: sampleAt(yOpt) };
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
      0.6,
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
    0.75,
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
