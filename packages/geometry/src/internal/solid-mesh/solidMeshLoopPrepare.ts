import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshLoop } from "../../geometry/solid/IAutoMovieSolidMeshLoop";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidMeshLoopState } from "./ISolidMeshLoopState";
import { solidMeshLoopKeeps } from "./solidMeshLoopKeeps";
import { solidMeshLoopState } from "./solidMeshLoopState";

export function solidMeshLoopPrepare(
  loops: readonly IAutoMovieSolidMesh.ILoop[],
  period: number | undefined,
): IAutoMovieSolidMeshLoop.Classifier {
  const raw: IAutoMovieSolidMeshLoop.Classifier = (
    u: number,
    v: number,
    jet: IAutoMovieSolidSurface.IJet,
    margin: number,
  ): boolean =>
    loops.every((l: IAutoMovieSolidMesh.ILoop): boolean =>
      solidMeshLoopKeeps(l, u, v, jet, margin, period),
    );
  if (period !== undefined && (!Number.isFinite(period) || period <= 0))
    return raw;
  const states: ISolidMeshLoopState[] = loops.map(
    (loop: IAutoMovieSolidMesh.ILoop): ISolidMeshLoopState =>
      solidMeshLoopState(loop, period),
  );
  const stateCount: number = states.length;
  return (
    u: number,
    v: number,
    jet: IAutoMovieSolidSurface.IJet,
    margin: number,
  ): boolean => {
    const ju: readonly [number, number, number] = jet.u;
    const jv: readonly [number, number, number] = jet.v;
    const jux: number = ju[0];
    const juy: number = ju[1];
    const juz: number = ju[2];
    const jvx: number = jv[0];
    const jvy: number = jv[1];
    const jvz: number = jv[2];
    const E: number = jux * jux + juy * juy + juz * juz;
    const F: number = jux * jvx + juy * jvy + juz * jvz;
    const G: number = jvx * jvx + jvy * jvy + jvz * jvz;
    const shear: number =
      E > 0 && G > 0 ? Math.abs(F) / Math.sqrt(E * G) : 1;
    const shearFactor: number = 1 - shear;
    const margin2: number = margin * margin;
    const marginLimit: number = margin2 * (1 + 1e-9);
    for (let s: number = 0; s < stateCount; s++) {
      const state: ISolidMeshLoopState = states[s]!;
      if (!state.side(u, v)) return false;

      // A point farther from the loop's chart box than the margin, by a
      // lower bound of the metric, is farther from every segment: with
      // `c = F / sqrt(E G)`, `E du^2 + 2 F du dv + G dv^2 >=
      // (1 - |c|) (E du^2 + G dv^2)`, and any offset to the loop has
      // `|du|`, `|dv|` at least the gaps to the box. The scan is skipped
      // only on a strict excess, so a tie still reads every segment.
      const box: readonly [number, number, number, number] = state.box;
      const gapU: number = Math.max(0, box[0] - u, u - box[1]);
      // An unbounded half width leaves no phase gap.
      const shiftedV: number =
        period === undefined
          ? v
          : v + period * Math.round((box[2] - v) / period);
      const gapV: number = Math.max(0, Math.abs(shiftedV - box[2]) - box[3]);
      if (
        shearFactor * (E * gapU * gapU + G * gapV * gapV) >
        marginLimit
      )
        continue;
      if (margin <= 0) continue;
      if (
        loopWithinMargin(
          state.coords,
          state.deltas,
          u,
          v,
          E,
          F,
          G,
          period,
          margin,
          margin2,
        )
      )
        return false;
    }
    return true;
  };
}

/** Early-exit squared-metric loop distance check against `margin`. */
function loopWithinMargin(
  coords: Float64Array,
  deltas: Float64Array,
  u: number,
  v: number,
  E: number,
  F: number,
  G: number,
  period: number | undefined,
  margin: number,
  margin2: number,
): boolean {
  const len: number = coords.length;
  const twoF: number = 2 * F;
  if (period === undefined) {
    for (let k2: number = 0; k2 < len; k2 += 2) {
      const px: number = u - coords[k2]!;
      const py: number = v - coords[k2 + 1]!;
      const dx: number = deltas[k2]!;
      const dy: number = deltas[k2 + 1]!;
      const dd: number = E * dx * dx + twoF * dx * dy + G * dy * dy;
      const pd: number = E * px * dx + F * (px * dy + py * dx) + G * py * dy;
      let t: number = 0;
      if (dd > 0) {
        const q: number = pd / dd;
        t = q <= 0 ? 0 : q >= 1 ? 1 : q;
      }
      const x: number = px - t * dx;
      const y: number = py - t * dy;
      const d2: number = E * x * x + twoF * x * y + G * y * y;
      if (d2 <= 0) return true;
      if (d2 < margin2 && Math.sqrt(d2) < margin) return true;
    }
  } else {
    for (let k2: number = 0; k2 < len; k2 += 2) {
      const av: number = coords[k2 + 1]!;
      const w: number = v + period * Math.round((av - v) / period);
      const px: number = u - coords[k2]!;
      const py: number = w - av;
      const dx: number = deltas[k2]!;
      const dy: number = deltas[k2 + 1]!;
      const dd: number = E * dx * dx + twoF * dx * dy + G * dy * dy;
      const pd: number = E * px * dx + F * (px * dy + py * dx) + G * py * dy;
      let t: number = 0;
      if (dd > 0) {
        const q: number = pd / dd;
        t = q <= 0 ? 0 : q >= 1 ? 1 : q;
      }
      const x: number = px - t * dx;
      const y: number = py - t * dy;
      const d2: number = E * x * x + twoF * x * y + G * y * y;
      if (d2 <= 0) return true;
      if (d2 < margin2 && Math.sqrt(d2) < margin) return true;
    }
  }
  return false;
}
