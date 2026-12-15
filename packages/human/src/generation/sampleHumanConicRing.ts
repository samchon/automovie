import { AutoMovieCoreViewChain } from "@automovie/core";
import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewChain,
} from "@automovie/interface";

/**
 * Sample one un-relieved conic section ring directly into world coordinates
 * without building a full view loft.
 *
 * Evaluates `AutoMovieCoreViewChain.of` and `AutoMovieCoreViewChain.read` at
 * `phaseCount` uniform phases `2 * pi * j / phaseCount` and places each planar
 * chart point `(u, v)` onto `frame` as
 * `frame.origin + u * frame.u + v * frame.v`. Returns `null` if the chain
 * faults or any ray has no admitted intersection so callers can fall back to
 * the full view-loft path.
 */
export function sampleHumanConicRing(
  input: IAutoMovieViewChain.IInput,
  frame: IAutoMovieLoftSectionFrame,
  phaseCount: number,
): Float64Array | null {
  const section: IAutoMovieViewChain.ISection =
    AutoMovieCoreViewChain.of(input);
  if (section.fault !== null) return null;
  const out: Float64Array = new Float64Array(3 * phaseCount);
  const ox: number = frame.origin[0];
  const oy: number = frame.origin[1];
  const oz: number = frame.origin[2];
  const ux: number = frame.u[0];
  const uy: number = frame.u[1];
  const uz: number = frame.u[2];
  const vx: number = frame.v[0];
  const vy: number = frame.v[1];
  const vz: number = frame.v[2];
  const twoPi: number = 2 * Math.PI;
  for (let j: number = 0; j < phaseCount; ++j) {
    const hit: IAutoMovieViewChain.IRead | null = AutoMovieCoreViewChain.read(
      section,
      (twoPi * j) / phaseCount,
    );
    if (hit === null) return null;
    const u: number = hit.point[0];
    const v: number = hit.point[1];
    const off: number = 3 * j;
    out[off] = ox + u * ux + v * vx;
    out[off + 1] = oy + u * uy + v * vy;
    out[off + 2] = oz + u * uz + v * vz;
  }
  return out;
}
