import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { canSplitHumanSection } from "./canSplitHumanSection";
import { fitHumanWristSections } from "./fitHumanWristSections";
import { placeHumanSketches } from "./placeHumanSketches";
import type { projectHumanWrist } from "./projectHumanWrist";

type Point = AutoMovieVector3Tuple;

/**
 * Continue the last complete forearm ring into the oblique palm ring.
 *
 * The earliest palm projection bounds the last complete ring. Trace
 * the longer generators to their own projections. A residual at the
 * projected end enters with zero derivative at both ends, leaving
 * both fitted tapes and the shared boundary sections intact.
 */
export function bridgeHumanWrist(
  arm: IHumanLimbTube,
  { turns, end, stations }: ReturnType<typeof projectHumanWrist>,
  palm: Point[],
  first: number,
  step: number,
  rows: Point[][],
  places: number[],
  stylion: number | undefined,
  notes: IAutoMovieConstructionDiagnostic[],
  accuracyMm?: number,
): void {
  if (!stations) return;
  const last: Point[] = rows.at(-1)!;
  const offsets: Point[] = palm.map((point, k) => AutoMovieGeometrySolidVector.sub(point, arm.at(stations[k]!, turns[k]!)));
  const at = (share: number, k: number): Point => {
    if (share === 0) return last[k]!;
    if (share === 1) return palm[k]!;
    const place: number = end + share * (stations[k]! - end);
    return AutoMovieGeometrySolidVector.add(arm.at(place, turns[k]!), AutoMovieGeometrySolidVector.scale(offsets[k]!, AutoMovieGeometryUnitStepOperations.smoothstep(share)));
  };
  const guards: Point[][] = [];
  const shares = placeHumanSketches({ reach: arm.reach, at }, turns.map((_, k) => k), step, [0, 1],
    (_, row) => guards.push(row), last, true);
  // Commit a continuous bridge only if each new contour partitions
  // the remaining strip without folding either diagonal.
  let before: Point[] = last;
  for (let i = 1; i + 1 < guards.length; ++i) {
    const guard = guards[i]!;
    if (!canSplitHumanSection(before, guard, palm)) {
      // The failed proposal is discarded as a whole. Give the
      // caller the longest remaining ruling of the retained strip.
      let length = 0;
      let witness = 0;
      for (let k = 0; k < last.length; ++k) {
        const distance = AutoMovieGeometrySolidVector.distance(last[k]!, palm[k]!);
        if (distance > length) {
          length = distance;
          witness = k;
        }
      }
      notes.push({
        node: "arm", contract: "the wrist joins the palm",
        detail: `At wrist share ${shares[i]}, the proposed section folds the strip. The retained ruling at column ${witness} spans ${length} mm (step ${step} mm).`,
      });
      return;
    }
    before = guard;
  }
  // A tilted first palm row can straddle the radial tape. Continue
  // the same plane solve through the exposed forearm up to that row.
  if (stylion !== undefined && end < stylion && stations.some((place) => place >= stylion))
    fitHumanWristSections(arm, stylion, 1, shares, guards, at, notes, "forearm", accuracyMm);
  for (let i = 1; i + 1 < shares.length; ++i) {
    rows.push(guards[i]!);
    places.push(end + shares[i]! * (first - end));
  }
}
