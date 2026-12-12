import type { AutoMovieSkinJoint } from "@automovie/interface";

import type { IHumanTongueSection } from "../head/mouth-construction/IHumanTongueSection";
import { readHumanTongueSection } from "../head/mouth-construction/readHumanTongueSection";
import type { IHumanTongueMetaHuman } from "./IHumanTongueMetaHuman";
import type { IHumanTongueRig } from "./IHumanTongueRig";
import { projectHumanSkinWeights } from "./projectHumanSkinWeights";
import { smoothstep5 } from "./smoothstep5";
import { swapSkinJointSide } from "./swapSkinJointSide";

/**
 * Interpolate the tongue's joint scores on a periodic grid with two poles.
 *
 * A closing ring has one point. Its only measured score independent of
 * phase is the station mean. Extend the angular component from zero at the
 * pole to its full value at the nearest interior station centre. The same
 * quintic interpolation between phases keeps both derivatives zero on the
 * midline even when mirrored joints exchange rank at the four-slot cutoff.
 * See docs/sources/tongue-polar-interpolation.md.
 *
 * @param back Root position in millimetres.
 * @param length Root-to-tip length in millimetres.
 * @param sections Rest sections ordered from the root to the tip.
 * @param law Joint means on the donor's station and phase grid.
 * @returns Projected scores at a rest point in metres.
 */
export function prepareHumanTongueWeights(
  back: number,
  length: number,
  sections: readonly IHumanTongueSection[],
  law: IHumanTongueMetaHuman,
): IHumanTongueRig["weigh"] {
  const stations: number = law.weights[0]!.station.length;
  const phases: number = law.weights[0]!.phase.length;
  const radiansToBins: number = phases / (2 * Math.PI);
  const extent: number = (law.length * stations) / law.axis;
  // The donor can extend past the recipient's anatomical root.
  const last: number = Math.min(stations, Math.ceil(extent - 0.5)) - 0.5;
  const rootSpan: number = extent - last;
  const opposite: number[] = Array.from(
    { length: phases },
    (_: unknown, k: number): number => (phases + phases / 2 - k) % phases,
  );
  interface IRow {
    joint: AutoMovieSkinJoint;
    mirror: AutoMovieSkinJoint | null;
    station: readonly number[];
    deviation: number[];
  }
  const rows: IRow[] = law.weights.map(
    (row: IHumanTongueMetaHuman.IWeight): IRow => ({
      joint: row.joint,
      mirror: row.left ? swapSkinJointSide(row.joint) : null,
      station: row.station,
      deviation: row.phase.map((value: number): number => value / row.mean - 1),
    }),
  );
  const largest: Float64Array = new Float64Array(5);
  return (point: readonly number[]): Map<AutoMovieSkinJoint, number> => {
    const share: number = (point[0]! * 1000 - back) / length;
    const section: IHumanTongueSection = readHumanTongueSection(sections, share);
    const distance: number = (1 - share) * extent;
    const s: number = Math.max(0, Math.min(stations - 1, distance - 0.5));
    const i: number = Math.min(stations - 2, Math.floor(s));
    const fraction: number = s - i;
    // atan2 of vertical and lateral shares with both denominators cleared.
    const rise: number =
      (2 * (1000 * point[1]! - section.centre) + section.down - section.up) * section.half;
    const across: number = 1000 * point[2]! * (section.up + section.down);
    const angle: number = (Math.atan2(rise, across) * radiansToBins + phases) % phases;
    const a: number = Math.floor(angle);
    const b: number = (a + 1) % phases;
    const u: number = smoothstep5(angle - a);
    const angular: number = smoothstep5(Math.min(2 * distance, share * extent / rootSpan));
    const first: number = angular * (1 - u);
    const second: number = angular * u;
    const weights: Map<AutoMovieSkinJoint, number> = new Map();
    for (const row of rows) {
      const low: number = row.station[i]!;
      const along: number = low + fraction * (row.station[i + 1]! - low);
      if (along === 0) continue;
      const offset: number[] = row.deviation;
      const score: number = along * (1 + first * offset[a]! + second * offset[b]!);
      if (score > 0) weights.set(row.joint, (weights.get(row.joint) ?? 0) + score);
      if (row.mirror === null) continue;
      const reflected: number =
        along * (1 + first * offset[opposite[a]!]! + second * offset[opposite[b]!]!);
      if (reflected > 0)
        weights.set(row.mirror, (weights.get(row.mirror) ?? 0) + reflected);
    }
    projectHumanSkinWeights(weights, largest);
    return weights;
  };
}
