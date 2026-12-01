import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
  IAutoMovieLoftSurfaceJet,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftRelief } from "./AutoMovieEngineLoftRelief";

/**
 * Shared relief addition for native originals and existing chain consumers.
 * Each operation preserves the original consumer's arithmetic order. Height,
 * shift and phase-turn evaluation remain owned by AutoMovieEngineLoftRelief.
 */
export namespace AutoMovieEngineLoftReliefCompose {
  /**
   * The position and first phase partial `phase` adds relief to in place, in
   * world millimetres and millimetres per radian.
   */
  export type IPhaseValue = Pick<IAutoMovieLoftSurfaceJet, "p" | "t">;

  /**
   * Add relief values to a fresh Point0; collapsed selects the existing pole
   * refusal.
   */
  export function point(
    p: AutoMovieVector3Tuple,
    reliefs: readonly IAutoMovieLoftRelief[],
    s: number,
    t: number,
    collapsed: boolean = false,
  ): void {
    for (const relief of reliefs) {
      const h: [number, number, number] = AutoMovieEngineLoftRelief.height(
        relief,
        s,
        t,
      );
      admitPole(h, collapsed);
      const d: number = h[0];
      if (d === 0) continue;
      const e: AutoMovieVector3Tuple = AutoMovieEngineLoftRelief.along(
        relief,
        s,
        t,
      );
      for (let k: number = 0; k < 3; k++) p[k]! += d * e[k]!;
    }
  }

  /** Add relief value/phase data to fresh p/t vectors without station2. */
  export function phase(
    value: IPhaseValue,
    reliefs: readonly IAutoMovieLoftRelief[],
    s: number,
    t: number,
    collapsed: boolean = false,
  ): void {
    for (const relief of reliefs) {
      const h: [number, number, number] = AutoMovieEngineLoftRelief.height(
        relief,
        s,
        t,
      );
      admitPole(h, collapsed);
      // A direction field turns with the phase by its own net's phase derivative (`AutoMovieEngineLoftRelief.bearing`).
      const [e, e1]: AutoMovieVector3Tuple[] =
        relief.bearing === undefined
          ? AutoMovieEngineLoftRelief.direction(relief, t)
          : (([p, , q]: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => [
              p!,
              q!,
            ])(AutoMovieEngineLoftRelief.bearing(relief, s, t));
      for (let k: number = 0; k < 3; k++) {
        value.p[k]! += h[0] * e[k]!;
        value.t[k]! += h[2] * e[k]! + h[0] * e1[k]!;
      }
    }
  }

  /**
   * Add full relief physical2 to a fresh world jet in station mm and phase
   * radians.
   */
  export function jet(
    value: IAutoMovieLoftSurfaceJet,
    reliefs: readonly IAutoMovieLoftRelief[],
    s: number,
    t: number,
  ): void {
    for (const relief of reliefs) {
      const h: number[] = AutoMovieEngineLoftRelief.jet(relief, s, t);
      if (h.every((x: number): boolean => x === 0)) continue;
      if (relief.bearing !== undefined) {
        // A direction field varies along the station as well: the product rule over `h e` with every partial of `e`.
        const [e, es, et, ess, est, ett] = AutoMovieEngineLoftRelief.bearing(
          relief,
          s,
          t,
        ) as [
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
          AutoMovieVector3Tuple,
        ];
        value.p = sum(value.p, scale(e, h[0]!));
        value.s = sum(value.s, scale(e, h[1]!), scale(es, h[0]!));
        value.t = sum(value.t, scale(e, h[2]!), scale(et, h[0]!));
        value.ss = sum(
          value.ss,
          scale(e, h[3]!),
          scale(es, 2 * h[1]!),
          scale(ess, h[0]!),
        );
        value.st = sum(
          value.st,
          scale(e, h[4]!),
          scale(et, h[1]!),
          scale(es, h[2]!),
          scale(est, h[0]!),
        );
        value.tt = sum(
          value.tt,
          scale(e, h[5]!),
          scale(et, 2 * h[2]!),
          scale(ett, h[0]!),
        );
        continue;
      }
      const [e, e1, e2]: [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ] = AutoMovieEngineLoftRelief.direction(relief, t);
      value.p = sum(value.p, scale(e, h[0]!));
      value.s = sum(value.s, scale(e, h[1]!));
      value.t = sum(sum(value.t, scale(e, h[2]!)), scale(e1, h[0]!));
      value.ss = sum(value.ss, scale(e, h[3]!));
      value.st = sum(sum(value.st, scale(e, h[4]!)), scale(e1, h[1]!));
      value.tt = sum(
        sum(sum(value.tt, scale(e, h[5]!)), scale(e1, 2 * h[2]!)),
        scale(e2, h[0]!),
      );
    }
  }
}

/*
 * A retained collapsed pole requires every feature's value/first orders to
 * vanish.
 */
function admitPole(height: readonly number[], collapsed: boolean): void {
  if (collapsed && height.some((x: number): boolean => x !== 0))
    throw new AutoMovieEngineLoftAdmissionError(
      "A deformed pole has no retained collapsed cap value.",
    );
}

/*
 * Preserve LoftJet's left-associated zero-initialized vector sum exactly.
 */
function sum(...vectors: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (const vector of vectors)
    for (let k: number = 0; k < 3; k++) out[k] += vector[k]!;
  return out;
}

/*
 * The original component-wise scalar multiplication, without regrouping.
 */
function scale(
  vector: readonly number[],
  factor: number,
): AutoMovieVector3Tuple {
  return [vector[0]! * factor, vector[1]! * factor, vector[2]! * factor];
}
