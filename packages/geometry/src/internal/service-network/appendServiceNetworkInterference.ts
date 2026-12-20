import type {
  IAutoMoviePropBox,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import {
  serviceMaintenanceBounds,
} from "../service-geometry/serviceMaintenanceBounds";
import {
  serviceSegmentClashes,
} from "../service-geometry/serviceSegmentClashes";
import {
  serviceSegmentSpanBounds,
} from "../service-geometry/serviceSegmentSpanBounds";

/** Append route clashes and maintenance clearance obstructions. */
export function appendServiceNetworkInterference(
  network: IAutoMovieServiceNetwork,
  root: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const segmentIndex: Map<string, number> = new Map(
    network.segments.map(
      (segment: IAutoMovieServiceSegment, index: number): [string, number] => [
        segment.id,
        index,
      ],
    ),
  );
  const boxes = new Map<IAutoMovieServiceSegment, IAutoMoviePropBox[]>();
  function bounds(segment: IAutoMovieServiceSegment): IAutoMoviePropBox[] {
    let spans = boxes.get(segment);
    if (!spans) {
      spans = serviceSegmentSpanBounds(segment);
      boxes.set(segment, spans);
    }
    return spans;
  }
  for (const clash of serviceSegmentClashes(network, bounds))
    out.push(
      "physics",
      `${root}.segments[${segmentIndex.get(clash.left)!}].route`,
      `run "${clash.left}" occupies the same volume as run "${clash.right}"`,
      clash.right,
    );

  network.nodes.forEach((node: IAutoMovieServiceNode, index: number): void => {
    const envelope: IAutoMoviePropBox | null = serviceMaintenanceBounds(node);
    if (envelope === null) return;
    const own: Set<string> = new Set(
      node.ports.map((port: IAutoMovieServicePort): string => port.id),
    );
    for (const segment of network.segments) {
      if (own.has(segment.from) || own.has(segment.to)) continue;
      const spans: IAutoMoviePropBox[] = bounds(segment);
      if (
        !spans.some((span: IAutoMoviePropBox): boolean =>
          propBoundsOverlap(envelope, span),
        )
      )
        continue;
      out.push(
        "physics",
        `${root}.nodes[${index}].maintenance`,
        `run "${segment.id}" obstructs the maintenance envelope of service node "${node.id}"`,
        segment.id,
      );
    }
  });
}
