import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanEyeSeat, IAutoMovieHumanEyelid, IAutoMovieHumanLoftAperture } from "@automovie/interface";
import { AutoMovieHumanLoftAperture } from "../../../lofting/AutoMovieHumanLoftAperture";
import { AutoMovieHumanEyeGlobe } from "../../../generation/AutoMovieHumanEyeGlobe";

import { rule } from "./rule";
import { SAMPLES } from "./SAMPLES";
import { seat } from "./seat";
import { add } from "./add";
import { sub } from "./sub";
import { scale } from "./scale";
import { dot } from "./dot";
import { prepareSmoothstep } from "./prepareSmoothstep";

export function create(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
): IAutoMovieHumanEyelid.ILid {
  const globe: IAutoMovieHumanEyelid.IGlobe = seat(aperture, eye);
  const raw: AutoMovieVector3Tuple[] = Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      AutoMovieHumanLoftAperture.evaluate(
        aperture,
        (2 * Math.PI * i) / SAMPLES,
      ),
  );

  // Projected coordinates relative to the globe centre.
  const plane: [number, number][] = raw.map(
    (p: AutoMovieVector3Tuple): [number, number] => [
      dot(sub(p, globe.centre), globe.lateral),
      dot(sub(p, globe.centre), globe.up),
    ],
  );

  // Orientation: every margin runs counter-clockwise in (lateral, up), the
  // right one as the declared reflection of the left (z to -z, t to -t), so
  // the outward normal is the tangent turned clockwise. A margin that runs
  // the other way was not built by that reflection.
  let area: number = 0;
  plane.forEach((a: [number, number], i: number): void => {
    const b: [number, number] = plane[(i + 1) % SAMPLES]!;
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
  const step: number[] = plane.map(
    (a: [number, number], i: number): number => {
      const b: [number, number] = plane[(i + 1) % SAMPLES]!;
      return Math.hypot(b[0] - a[0], b[1] - a[1]);
    },
  );
  function along(from: number, to: number): number {
    let s: number = 0;
    for (let i: number = from; i !== to; i = (i + 1) % SAMPLES) s += step[i]!;
    return s;
  }
  function arc(from: number, to: number): number[] {
    const out: number[] = [];
    for (let i: number = from; i !== to; i = (i + 1) % SAMPLES) out.push(i);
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
  const radial: number = AutoMovieHumanEyeGlobe.dimensions.radial;
  const taper = prepareSmoothstep(0, rule.taper, smooth);
  const globeBlend = prepareSmoothstep(0.85 * radial, 0.95 * radial, smooth);

  const samples: IAutoMovieHumanEyelid.ISample[] = raw.map(
    (p: AutoMovieVector3Tuple, i: number): IAutoMovieHumanEyelid.ISample => {
      const before: [number, number] = plane[(i + SAMPLES - 1) % SAMPLES]!;
      const after: [number, number] = plane[(i + 1) % SAMPLES]!;
      const tl: number = after[0] - before[0];
      const tv: number = after[1] - before[1];
      const tlen: number = Math.hypot(tl, tv) || 1;
      const t2: [number, number] = [tl / tlen, tv / tlen];
      const o2: [number, number] = [turn * t2[1], -turn * t2[0]];
      const tangent: AutoMovieVector3Tuple = add(
        scale(globe.lateral, t2[0]),
        scale(globe.up, t2[1]),
      );
      const outward: AutoMovieVector3Tuple = add(
        scale(globe.lateral, o2[0]),
        scale(globe.up, o2[1]),
      );

      // Posterior edge: on the globe where it lies behind the point, the
      // calibrated depth beyond its silhouette, never inside it.
      const rho: number = Math.hypot(plane[i]![0], plane[i]![1]);
      const depth: number = dot(sub(p, globe.centre), globe.forward);
      const globeDepth: number | null = AutoMovieHumanEyeGlobe.anterior(rho);
      let placed: number = depth;
      if (globeDepth !== null) {
        const surface: number = globeDepth + rule.gap;
        const w: number = 1 - globeBlend(rho);
        const free: number = Math.max(depth, surface);
        placed = w > 0 ? w * surface + (1 - w) * free : free;
      }
      const contact: AutoMovieVector3Tuple = add(
        p,
        scale(globe.forward, placed - depth),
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
        (upper ? rule.upper : rule.lower) *
        (rule.merge + (1 - rule.merge) * taper(corner));
      return {
        phase: (2 * Math.PI * i) / SAMPLES,
        contact,
        anterior: add(
          contact,
          add(scale(globe.forward, thickness), scale(outward, rule.offset)),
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
