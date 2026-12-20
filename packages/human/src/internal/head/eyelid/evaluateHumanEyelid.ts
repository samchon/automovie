import { AutoMovieGeometryEnvelope, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanLoftApertureEvaluate } from "../../loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { humanLoftAperturePhases } from "../../loft-sampling/loft-aperture/humanLoftAperturePhases";
import { humanEyeGlobeAnterior } from "../eye-globe/humanEyeGlobeAnterior";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { HUMAN_EYELID_SAMPLES } from "./HUMAN_EYELID_SAMPLES";
import { humanEyelidPrepareSmoothstep } from "./humanEyelidPrepareSmoothstep";
import { humanEyelidRule } from "./humanEyelidRule";
import { humanEyelidSeat } from "./humanEyelidSeat";

/** Share the eye seat and contact law while keeping the two sampling contracts separate. */
export function evaluateHumanEyelid(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
  fitted: boolean,
  multiple: number = 1,
  angularSamples: number = HUMAN_EYELID_SAMPLES,
): Omit<IAutoMovieHumanEyelid.IColumns, "reaches"> {
  const globe: IAutoMovieHumanEyelid.IGlobe = humanEyelidSeat(aperture, eye);
  const phases: number[] = humanLoftAperturePhases(
    angularSamples,
    fitted ? aperture.landmarkPhases : undefined,
    multiple,
  );
  const count: number = phases.length;
  const tangentAt: AutoMovieVector3Tuple[] = [];
  const raw: AutoMovieVector3Tuple[] = phases.map(
    (phase: number): AutoMovieVector3Tuple => {
      if (!fitted) return humanLoftApertureEvaluate(aperture, phase);
      const derivative: AutoMovieVector3Tuple = [0, 0, 0];
      tangentAt.push(derivative);
      return humanLoftApertureEvaluate(aperture, phase, derivative);
    },
  );

  // Projected coordinates relative to the globe centre.
  const plane: [number, number][] = raw.map(
    (p: AutoMovieVector3Tuple): [number, number] => [
      AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(p, globe.centre),
        globe.lateral,
      ),
      AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(p, globe.centre),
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
    const b: [number, number] = plane[(i + 1) % count]!;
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
  const lengthAt: Float64Array = new Float64Array(count + 1);
  for (let i: number = 0; i < count; i++) {
    const a = plane[i]!;
    const b = plane[(i + 1) % count]!;
    lengthAt[i + 1] = lengthAt[i]! + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  function distance(a: number, b: number): number {
    const direct: number = Math.abs(lengthAt[b]! - lengthAt[a]!);
    return Math.min(direct, lengthAt[count]! - direct);
  }
  function arc(from: number, to: number): number[] {
    const out: number[] = [];
    for (let i: number = from; i !== to; i = (i + 1) % count) out.push(i);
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
  const smooth = AutoMovieGeometryEnvelope.prepareSmooth();
  const geometry = humanEyeGlobeDerive();
  const radial: number = humanEyeGlobeDimensions.radial;
  const taper = humanEyelidPrepareSmoothstep(0, humanEyelidRule.taper, smooth);
  const globeBlend = humanEyelidPrepareSmoothstep(
    0.85 * radial,
    0.95 * radial,
    smooth,
  );

  const samples: IAutoMovieHumanEyelid.ISample[] = raw.map(
    (p: AutoMovieVector3Tuple, i: number): IAutoMovieHumanEyelid.ISample => {
      const tangent3 = tangentAt[i];
      const before = plane[(i + count - 1) % count]!;
      const after = plane[(i + 1) % count]!;
      const tl: number = tangent3 === undefined
        ? after[0] - before[0] : AutoMovieGeometrySolidVector.dot(tangent3, globe.lateral);
      const tv: number = tangent3 === undefined
        ? after[1] - before[1] : AutoMovieGeometrySolidVector.dot(tangent3, globe.up);
      const tlen: number = Math.hypot(tl, tv) || 1;
      const t2: [number, number] = [tl / tlen, tv / tlen];
      const o2: [number, number] = [turn * t2[1], -turn * t2[0]];
      const tangent: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(globe.lateral, t2[0]),
        AutoMovieGeometrySolidVector.scale(globe.up, t2[1]),
      );
      const outward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(globe.lateral, o2[0]),
        AutoMovieGeometrySolidVector.scale(globe.up, o2[1]),
      );

      // Posterior edge: on the globe where it lies behind the point, the
      // calibrated depth beyond its silhouette, never inside it.
      const rho: number = Math.hypot(plane[i]![0], plane[i]![1]);
      const depth: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, globe.centre), globe.forward);
      const globeDepth: number | null = humanEyeGlobeAnterior(rho, geometry);
      let placed: number = depth;
      if (globeDepth !== null) {
        const surface: number = globeDepth + humanEyelidRule.gap;
        const w: number = 1 - globeBlend(rho);
        const free: number = Math.max(depth, surface);
        placed = w > 0 ? w * surface + (1 - w) * free : free;
      }
      const contact: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        p,
        AutoMovieGeometrySolidVector.scale(globe.forward, placed - depth),
      );

      const upper: boolean = upperArc.has(i);
      const toMedial: number = distance(i, medial);
      const toLateral: number = distance(i, lateral);
      const length: number = toMedial + toLateral;
      const corner: number = Math.min(toMedial, toLateral);
      const thickness: number =
        (upper ? humanEyelidRule.upper : humanEyelidRule.lower) *
        (humanEyelidRule.merge + (1 - humanEyelidRule.merge) * taper(corner));
      return {
        phase: phases[i]!,
        contact,
        anterior: AutoMovieGeometrySolidVector.add(
          contact,
          AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(globe.forward, thickness), AutoMovieGeometrySolidVector.scale(outward, humanEyelidRule.offset)),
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
  return { name: aperture.name, globe, columns: samples, medial, lateral };
}
