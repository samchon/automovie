import type {
  IAutoMoviePropBox,
  IAutoMovieServiceClash,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServiceSegment,
} from "@automovie/interface";

import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import { portOwners } from "../service-network/portOwners";
import { serviceSegmentSpanBounds } from "./serviceSegmentSpanBounds";

/** Find ordered overlapping service runs while exempting shared endpoint nodes. */
export function serviceSegmentClashes(
  network: IAutoMovieServiceNetwork,
  bounds: typeof serviceSegmentSpanBounds = serviceSegmentSpanBounds,
): IAutoMovieServiceClash[] {
  const owner: Map<string, IAutoMovieServiceNode> = portOwners(network);
  const measurable: IAutoMovieServiceSegment[] = network.segments.filter(
    (segment: IAutoMovieServiceSegment): boolean => segment.route.length > 1,
  );
  const spans: IAutoMoviePropBox[][] = measurable.map(
    (segment: IAutoMovieServiceSegment): IAutoMoviePropBox[] =>
      bounds(segment),
  );
  const touched: Set<string>[] = measurable.map(
    (segment: IAutoMovieServiceSegment): Set<string> =>
      new Set(
        [owner.get(segment.from), owner.get(segment.to)]
          .flatMap(
            (
              node: IAutoMovieServiceNode | undefined,
            ): IAutoMovieServiceNode[] => (node === undefined ? [] : [node]),
          )
          .map((node: IAutoMovieServiceNode): string => node.id),
      ),
  );
  const clashes: IAutoMovieServiceClash[] = [];
  for (let left: number = 0; left < measurable.length; ++left)
    for (let right: number = left + 1; right < measurable.length; ++right) {
      if (
        [...touched[left]!].some((id: string): boolean =>
          touched[right]!.has(id),
        )
      )
        continue;
      const hit: boolean = spans[left]!.some(
        (one: IAutoMoviePropBox): boolean =>
          spans[right]!.some((other: IAutoMoviePropBox): boolean =>
            propBoundsOverlap(one, other),
          ),
      );
      if (hit)
        clashes.push({
          left: measurable[left]!.id,
          right: measurable[right]!.id,
        });
    }
  return clashes;
}
