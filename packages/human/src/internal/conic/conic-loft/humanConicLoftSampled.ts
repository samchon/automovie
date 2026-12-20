import { AutoMovieGeometryLoftPoint, AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_LOFT_STATIONS_BODY_PITCH_MM } from "../../loft-sampling/loft-stations/HUMAN_LOFT_STATIONS_BODY_PITCH_MM";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";

/**
 * Apply the existing phase-turn density rule to the actual original part. The
 * supplied stations are regular wall rings, including cap starts and
 * excluding collapsed poles/cap interiors. All emitted cap layers remain in
 * the supplied part's own stations.
 */
export function humanConicLoftSampled(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "turn" | "pitch" | "phase" | "reliefs"
  >,
  made: IAutoMovieViewPart,
  stations: readonly number[],
): IAutoMovieViewPart {
  if (family.turn === undefined) return made;

  // Phases spaced by turn: read on the part's own lofted chain, whose phase is its sections' B-spline parameter, not their conics' polar
  // angle. Read on the conics, the phases of a flat section 40 by 5 mm clustered where its conics turn and its rings still turned by
  // 0.46 rad between two of them, against 0.1 asked.
  const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(made);
  if (loft.chain === null) return made;
  const finest: number = Math.min(
    family.phase ?? Infinity,
    ...(family.reliefs ?? []).map(
      (relief: IAutoMovieLoftRelief): number =>
        (relief.phases.end - relief.phases.start) / (relief.columns - 3),
    ),
  );
  const phases: number[] = spaced(
    loft.chain,
    stations,
    family.pitch ?? HUMAN_LOFT_STATIONS_BODY_PITCH_MM,
    family.turn,
    finest,
  );
  return { ...made, samples: phases.length, phases };
}

/** Coarsest ring sampling resolution `spaced` starts its refinement at. */
const SPACING_SAMPLES_MIN: number = 64;

/**
 * Finest ring sampling resolution `spaced` refines to — the resolution the
 * rule used to fix — now the ceiling its convergence check falls back on.
 */
const SPACING_SAMPLES_MAX: number = 1024;

/**
 * Relative stability of the density integral between two refinement levels
 * at which `spaced` stops doubling. The count quantization — one eighth of
 * the total — is two orders coarser, so a stable integral fixes the count
 * and the phase placement up to the rounding boundary.
 */
const SPACING_CONVERGENCE: number = 1e-3;

/**
 * A part's ring phases spaced by its rings' length and turn (`IFamily.turn`).
 *
 * Every station's ring of the lofted chain is read at a doubling number of
 * phases from `SPACING_SAMPLES_MIN` to `SPACING_SAMPLES_MAX`. Over each step
 * between two of them the density is the largest any ring asks for: its
 * chord over `pitch`, its turn there over `turn`, or the step over
 * `finest`, the finest relief net's column. Chord and turn density per step
 * halve as the step halves while the steps double, so the density integral
 * converges as the resolution refines; once two levels agree within
 * `SPACING_CONVERGENCE` the finest so far serves. The phases stand at equal
 * shares of that density's integral from phase 0, a multiple of 8 of them
 * and at least 48, as the uniform rule's count is.
 *
 * Ring points, edge tangents and turns live in flat reusable scratch
 * buffers; one edge's unit tangent is computed once per resolution, where
 * the fixed-resolution rule computed every edge twice.
 *
 * @param chain The part lofted on uniform phases.
 * @param stations The stations its fields own, mm.
 * @param pitch Largest distance between neighbouring phases, mm.
 * @param turn Largest turn between neighbouring phases, radians.
 * @param finest Finest relief net's column, radians.
 */
function spaced(
  chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]>,
  stations: readonly number[],
  pitch: number,
  turn: number,
  finest: number,
): number[] {
  const stationCount: number = stations.length;
  const ringCache: Float64Array = new Float64Array(
    stationCount * SPACING_SAMPLES_MAX * 3,
  );
  const stationInfinite: Uint8Array = new Uint8Array(stationCount);
  const edges: Float64Array = new Float64Array(3 * SPACING_SAMPLES_MAX);
  const lengths: Float64Array = new Float64Array(SPACING_SAMPLES_MAX);
  const turns: Float64Array = new Float64Array(SPACING_SAMPLES_MAX);
  const samplers: ((t: number) => number[])[] = stations.map(
    (s: number): ((t: number) => number[]) =>
      humanCalibratedSection(AutoMovieGeometryLoftPoint.sampler(chain, s)),
  );
  let density: number[] = [];
  let step: number = 0;
  let total: number = 0;
  let resolved: number = SPACING_SAMPLES_MIN;
  for (
    let samples: number = SPACING_SAMPLES_MIN;
    samples <= SPACING_SAMPLES_MAX;
    samples *= 2
  ) {
    step = (2 * Math.PI) / samples;
    resolved = samples;
    const stride: number = SPACING_SAMPLES_MAX / samples;
    const firstLevel: boolean = samples === SPACING_SAMPLES_MIN;
    const next: number[] = new Array<number>(samples).fill(step / finest);
    for (let s: number = 0; s < stationCount; ++s) {
      const skipped: number = stationInfinite[s]!;
      if (skipped !== 0) continue;
      const at: (t: number) => number[] = samplers[s]!;
      const ringOffset: number = s * SPACING_SAMPLES_MAX * 3;
      let infinite: boolean = false;
      // On doubling levels, even indices already hold bit-identical evaluations
      // from the previous level (`2k * (step / 2) === k * step` in binary64).
      const startIndex: number = firstLevel ? 0 : 1;
      const indexStep: number = firstLevel ? 1 : 2;
      for (let j: number = startIndex; j < samples; j += indexStep) {
        const p: number[] = at(j * step);
        const x: number = p[0]!;
        const y: number = p[1]!;
        const z: number = p[2]!;
        if (
          Math.abs(x) === Infinity ||
          Math.abs(y) === Infinity ||
          Math.abs(z) === Infinity
        )
          infinite = true;
        const slot: number = ringOffset + 3 * (j * stride);
        ringCache[slot] = x;
        ringCache[slot + 1] = y;
        ringCache[slot + 2] = z;
      }
      if (infinite) {
        stationInfinite[s] = 1;
        continue;
      }
      // One unit tangent and chord length per edge, reused by both turns and chord density.
      for (let j: number = 0; j < samples; ++j) {
        const a: number = ringOffset + 3 * (j * stride);
        const b: number = ringOffset + 3 * (((j + 1) % samples) * stride);
        const dx: number = ringCache[b]! - ringCache[a]!;
        const dy: number = ringCache[b + 1]! - ringCache[a + 1]!;
        const dz: number = ringCache[b + 2]! - ringCache[a + 2]!;
        const l: number = Math.hypot(dx, dy, dz);
        lengths[j] = l;
        const e: number = 3 * j;
        edges[e] = dx / l;
        edges[e + 1] = dy / l;
        edges[e + 2] = dz / l;
      }
      for (let j: number = 0; j < samples; ++j) {
        const a: number = 3 * ((j + samples - 1) % samples);
        const b: number = 3 * j;
        turns[j] = Math.acos(
          Math.max(
            -1,
            Math.min(
              1,
              edges[a]! * edges[b]! +
                edges[a + 1]! * edges[b + 1]! +
                edges[a + 2]! * edges[b + 2]!,
            ),
          ),
        );
      }
      for (let j: number = 0; j < samples; ++j) {
        // Over the step from sample j to j + 1: its chord, and the larger of the turns at its two ends.
        next[j] = Math.max(
          next[j]!,
          lengths[j]! / pitch,
          Math.max(turns[j]!, turns[(j + 1) % samples]!) / turn,
        );
      }
    }
    const refined: number = next.reduce(
      (sum: number, x: number): number => sum + x,
      0,
    );
    density = next;
    if (
      samples > SPACING_SAMPLES_MIN &&
      Math.abs(refined - total) <= SPACING_CONVERGENCE * refined
    ) {
      total = refined;
      break;
    }
    total = refined;
  }
  const count: number = Math.max(48, 8 * Math.ceil(total / 8));
  const phases: number[] = [];
  let below: number = 0;
  for (let j: number = 0, k: number = 0; j < resolved && k < count; ++j) {
    // The phases whose share of the integral falls in this step, read linearly within it.
    while (k < count && (total * k) / count <= below + density[j]! + 1e-12) {
      phases.push((j + ((total * k) / count - below) / density[j]!) * step);
      ++k;
    }
    below += density[j]!;
  }
  return phases;
}
