import {
  AutoMovieEngineEnvelope,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanLoftApertureEvaluate } from "../../loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { humanEyeGlobeAnterior } from "../eye-globe/humanEyeGlobeAnterior";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { HUMAN_EYELID_SAMPLES } from "./HUMAN_EYELID_SAMPLES";
import { humanEyelidPrepareSmoothstep } from "./humanEyelidPrepareSmoothstep";
import { humanEyelidRule } from "./humanEyelidRule";
import { humanEyelidSeat } from "./humanEyelidSeat";

/**
 * Evaluate the lid of an eye aperture.
 *
 * @param aperture Eye aperture, its margin the lid contact line
 * @param eye Calibrated eye sphere behind it
 * @returns The lid samples and the seated globe
 */
export function humanEyelidCreate(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
): IAutoMovieHumanEyelid.ILid {
  const globe: IAutoMovieHumanEyelid.IGlobe = humanEyelidSeat(aperture, eye);
  const raw: AutoMovieVector3Tuple[] = Array.from(
    { length: HUMAN_EYELID_SAMPLES },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      humanLoftApertureEvaluate(
        aperture,
        (2 * Math.PI * i) / HUMAN_EYELID_SAMPLES,
      ),
  );

  // Projected coordinates relative to the globe centre.
  const plane: [number, number][] = raw.map(
    (p: AutoMovieVector3Tuple): [number, number] => [
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.sub(p, globe.centre),
        globe.lateral,
      ),
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.sub(p, globe.centre),
        globe.up,
      ),
    ],
  );

  // Orientation: every margin runs counter-clockwise in (lateral, up), the
  // right one as the declared reflection of the left (z to -z, t to -t), so
  // the outward normal is the tangent turned clockwise. A margin that runs
  // the other way was not built by that reflection.
  let area: number = 0;
  plane.forEach((a: [number, number], i: number): void => {
    const b: [number, number] = plane[(i + 1) % HUMAN_EYELID_SAMPLES]!;
    area += a[0] * b[1] - b[0] * a[1];
  });
  if (area <= 0)
    throw new Error(
      `Lid margin ${aperture.name} runs clockwise; build it as the reflection of the canonical side`,
    );
  const turn: number = 1;

  // Canthi: the lateral extremes; the medial one lies nearer the
  // body's midline (z = 0 in the registered frame).
  let lo: number = 0;
  let hi: number = 0;
  plane.forEach((q: [number, number], i: number): void => {
    if (q[0] < plane[lo]![0]) lo = i;
    if (q[0] > plane[hi]![0]) hi = i;
  });
  const medial: number =
    Math.abs(raw[lo]![2]) < Math.abs(raw[hi]![2]) ? lo : hi;
  const lateral: number = medial === lo ? hi : lo;

  // Arc lengths, and which of the two arcs between the canthi is upper.
  const step: number[] = plane.map((a: [number, number], i: number): number => {
    const b: [number, number] = plane[(i + 1) % HUMAN_EYELID_SAMPLES]!;
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  });
  function along(from: number, to: number): number {
    let s: number = 0;
    for (let i: number = from; i !== to; i = (i + 1) % HUMAN_EYELID_SAMPLES) s += step[i]!;
    return s;
  }
  function arc(from: number, to: number): number[] {
    const out: number[] = [];
    for (let i: number = from; i !== to; i = (i + 1) % HUMAN_EYELID_SAMPLES) out.push(i);
    out.push(to);
    return out;
  }
  const first: number[] = arc(medial, lateral);
  const second: number[] = arc(lateral, medial);
  function height(list: number[]): number {
    return (
      list.reduce((s: number, i: number): number => s + plane[i]![1], 0) /
      list.length
    );
  }
  const upperArc: Set<number> = new Set(
    height(first) > height(second) ? first : second,
  );
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();
  const radial: number = humanEyeGlobeDimensions.radial;
  const taper = humanEyelidPrepareSmoothstep(0, humanEyelidRule.taper, smooth);
  const globeBlend = humanEyelidPrepareSmoothstep(
    0.85 * radial,
    0.95 * radial,
    smooth,
  );

  const samples: IAutoMovieHumanEyelid.ISample[] = raw.map(
    (p: AutoMovieVector3Tuple, i: number): IAutoMovieHumanEyelid.ISample => {
      const before: [number, number] = plane[(i + HUMAN_EYELID_SAMPLES - 1) % HUMAN_EYELID_SAMPLES]!;
      const after: [number, number] = plane[(i + 1) % HUMAN_EYELID_SAMPLES]!;
      const tl: number = after[0] - before[0];
      const tv: number = after[1] - before[1];
      const tlen: number = Math.hypot(tl, tv) || 1;
      const t2: [number, number] = [tl / tlen, tv / tlen];
      const o2: [number, number] = [turn * t2[1], -turn * t2[0]];
      const tangent: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(globe.lateral, t2[0]),
        AutoMovieEngineSolidVector.scale(globe.up, t2[1]),
      );
      const outward: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(globe.lateral, o2[0]),
        AutoMovieEngineSolidVector.scale(globe.up, o2[1]),
      );

      // Posterior edge: on the globe where it lies behind the point, the
      // calibrated depth beyond its silhouette, never inside it.
      const rho: number = Math.hypot(plane[i]![0], plane[i]![1]);
      const depth: number = AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(p, globe.centre), globe.forward);
      const globeDepth: number | null = humanEyeGlobeAnterior(rho);
      let placed: number = depth;
      if (globeDepth !== null) {
        const surface: number = globeDepth + humanEyelidRule.gap;
        const w: number = 1 - globeBlend(rho);
        const free: number = Math.max(depth, surface);
        placed = w > 0 ? w * surface + (1 - w) * free : free;
      }
      const contact: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
        p,
        AutoMovieEngineSolidVector.scale(globe.forward, placed - depth),
      );

      const upper: boolean = upperArc.has(i);
      const toMedial: number = Math.min(along(i, medial), along(medial, i));
      const toLateral: number = Math.min(
        along(i, lateral),
        along(lateral, i),
      );
      const length: number = toMedial + toLateral;
      const corner: number = Math.min(toMedial, toLateral);
      const thickness: number =
        (upper ? humanEyelidRule.upper : humanEyelidRule.lower) *
        (humanEyelidRule.merge + (1 - humanEyelidRule.merge) * taper(corner));
      return {
        phase: (2 * Math.PI * i) / HUMAN_EYELID_SAMPLES,
        contact,
        anterior: AutoMovieEngineSolidVector.add(
          contact,
          AutoMovieEngineSolidVector.add(AutoMovieEngineSolidVector.scale(globe.forward, thickness), AutoMovieEngineSolidVector.scale(outward, humanEyelidRule.offset)),
        ),
        outward,
        tangent,
        rho,
        upper,
        corner,
        position: length > 0 ? toMedial / length : 0,
        thickness,
      };
    },
  );
  return { name: aperture.name, globe, samples, medial, lateral };
}
