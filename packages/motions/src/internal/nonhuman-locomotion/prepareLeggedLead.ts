import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import type { ILeggedLeadRegion } from "./leggedLead-operations/ILeggedLeadRegion";
import { readLeggedLeadRegions } from "./leggedLead-operations/readLeggedLeadRegions";

/**
 * The lead a leaded gait takes where no cue names one: the inside of the turn
 * the entity is in or comes to, as a horse canters on the inside lead on a
 * circle and is asked for the lead of the coming turn on a straight. Between
 * two turns of opposite sides the lead changes at the middle of the straight
 * that joins them, where a figure of eight changes rein. A trajectory without a
 * turn takes the left lead.
 */
export function prepareLeggedLead(
  plan: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => IAutoMovieMotionLegged.Lead {
  const regions: ILeggedLeadRegion[] = readLeggedLeadRegions(plan);
  const changes: number[] = regions.map(
    (region: ILeggedLeadRegion, index: number): number => {
      const before: ILeggedLeadRegion | undefined = regions[index - 1];
      return before === undefined || before.side === region.side
        ? -Infinity
        : (before.to + region.from) / 2;
    },
  );
  // The first stretch that starts after a distance, and the first that has not
  // ended before it: a stretch holds it when the second comes first.
  const nextBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      regions.length,
      (index: number): number => regions[index]!.from,
    );
  const holdingBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      regions.length,
      (index: number): number => regions[index]!.to,
    );
  return (distance: number): IAutoMovieMotionLegged.Lead => {
    const next: number = nextBy(distance);
    const holding: number = holdingBy(distance);
    if (holding < next) return regions[holding]!.side;
    const before: ILeggedLeadRegion | undefined = regions[next - 1];
    const region: ILeggedLeadRegion | undefined = regions[next];
    if (region === undefined) return before?.side ?? "left";
    return distance < changes[next]! ? before!.side : region.side;
  };
}
