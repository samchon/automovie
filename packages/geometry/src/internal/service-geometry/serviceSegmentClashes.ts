import type {
  IAutoMovieServiceClash,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServiceSegment,
} from "@automovie/interface";

import { portOwners } from "../service-network/portOwners";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import type { IServiceRun } from "./IServiceRun";
import { prepareServiceRun } from "./prepareServiceRun";
import { serviceRunsClash } from "./serviceRunsClash";
import { serviceSegmentSpanBounds } from "./serviceSegmentSpanBounds";

/**
 * Find ordered pairs of service runs that occupy one volume outside the
 * fittings they share.
 */
export function serviceSegmentClashes(
  network: IAutoMovieServiceNetwork,
  bounds: typeof serviceSegmentSpanBounds = serviceSegmentSpanBounds,
): IAutoMovieServiceClash[] {
  const owner: Map<string, IAutoMovieServiceNode> = portOwners(network);
  const measurable: IAutoMovieServiceSegment[] = network.segments.filter(
    (segment: IAutoMovieServiceSegment): boolean => segment.route.length > 1,
  );
  const runs: IServiceRun[] = measurable.map(
    (segment: IAutoMovieServiceSegment): IServiceRun =>
      prepareServiceRun(segment, bounds(segment), [
        owner.get(segment.from)?.id,
        owner.get(segment.to)?.id,
      ]),
  );
  const work: ISurfaceGapWorkspace =
    createSurfaceGapWorkspace(
      runs.flatMap(({ spans, joints, places }) => [
        ...spans,
        ...joints,
        ...places,
      ]),
    );
  const clashes: IAutoMovieServiceClash[] = [];
  for (let left: number = 0; left < measurable.length; ++left)
    for (let right: number = left + 1; right < measurable.length; ++right)
      if (serviceRunsClash(runs[left]!, runs[right]!, work))
        clashes.push({
          left: measurable[left]!.id,
          right: measurable[right]!.id,
        });
  return clashes;
}
