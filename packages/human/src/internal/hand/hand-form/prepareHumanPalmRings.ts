import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandClear,
} from "@automovie/interface";

import { HUMAN_HAND_VECTOR_TWO_PI } from "../hand-vector/HUMAN_HAND_VECTOR_TWO_PI";
import type { HumanPalmRingReader } from "./HumanPalmRingReader";

/**
 * Retain one palm contour for the hand law. Different hands can share a
 * section profile while their thumb and valley parameters change the
 * clearance targets. Compare the actual targets in mm, including margins.
 * The retained vertices stay private even on the first read.
 */
export function prepareHumanPalmRings(): HumanPalmRingReader {
  let previous: number[] = [];
  let rings: AutoMovieVector3Tuple[][] = [];
  return (
    prior: Parameters<HumanPalmRingReader>[0],
    palm: Parameters<HumanPalmRingReader>[1],
    clear: readonly IAutoMovieHumanHandClear[],
  ): AutoMovieVector3Tuple[][] => {
    const order: number = prior.palmSection.order;
    const toward: number = palm.span;
    // Include lengths to distinguish partitions of the same scalar sequence.
    const key: number[] = [
      order,
      toward,
      prior.branch,
      prior.palm.stations.length,
      ...prior.palm.stations,
      prior.palm.series.length,
    ];
    for (const row of prior.palm.series) key.push(row.length, ...row);
    for (let i: number = 0; i < 2; i++)
      key.push(prior.ends[i]![0]!, prior.ends[i]![1]!);
    key.push(prior.webs.length);
    for (const web of prior.webs)
      key.push(web.a, web.b, web.c, web.depth, web.width, web.reach);
    for (const target of clear) key.push(...target.point, target.margin);

    if (
      previous.length !== key.length ||
      !key.every((v: number, i: number): boolean => Object.is(v, previous[i]))
    ) {
      const step: number = 4; // Axial spacing, mm.
      const phases: number[] = Array.from(
        { length: order },
        (_: unknown, m: number): number => (-HUMAN_HAND_VECTOR_TWO_PI * m) / order,
      );
      function ringAt(d: number): AutoMovieVector3Tuple[] {
        const u: number = d / toward;
        return phases.map((t: number): AutoMovieVector3Tuple =>
          palm.point(u, t),
        );
      }
      // Start where every web and branch target has its nearest contour
      // sample beyond it along the hand. Preserve grid and first tie order.
      let start: number = 0;
      let accepted: AutoMovieVector3Tuple[] | undefined;
      for (; start < toward - step; start += 0.25) {
        const ring: AutoMovieVector3Tuple[] = ringAt(start);
        if (
          clear.every((x: IAutoMovieHumanHandClear): boolean => {
            let near: AutoMovieVector3Tuple = ring[0]!;
            let best: number = Infinity;
            for (const p of ring) {
              const e: number = Math.hypot(p[1] - x.point[1], p[2] - x.point[2]);
              if (e < best) {
                best = e;
                near = p;
              }
            }
            return near[0] - x.point[0] >= x.margin;
          })
        ) {
          accepted = ring;
          break;
        }
      }
      const next: AutoMovieVector3Tuple[][] = [accepted ?? ringAt(start)];
      for (let d: number = start + step; d < toward - 2; d += step)
        next.push(ringAt(d));
      next.push(ringAt(toward - 1.2), ringAt(toward));
      rings = next.reverse();
      previous = key;
    }
    return rings.map((ring: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] =>
      ring.map((p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [...p]),
    );
  };
}
