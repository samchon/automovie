import type {
  IAutoMoviePropBox,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import { segmentBoxDistance } from "../segment-geometry/segmentBoxDistance";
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
      const { route, radius }: IAutoMovieServiceSegment = segment;
      // A run enters where its centre line comes nearer than its radius; the
      // boxes only spare the measurement of spans that are far away.
      const enters: boolean = bounds(segment).some(
        (span: IAutoMoviePropBox, at: number): boolean =>
          propBoundsOverlap(envelope, span) &&
          segmentBoxDistance(route[at]!, route[at + 1]!, envelope) <
            radius - weldDistance(Math.max(farthest(route[at]!), farthest(route[at + 1]!))),
      );
      if (!enters) continue;
      out.push(
        "physics",
        `${root}.nodes[${index}].maintenance`,
        `run "${segment.id}" obstructs the maintenance envelope of service node "${node.id}"`,
        segment.id,
      );
    }
  });
}

/** Largest coordinate of a point, without its sign. */
function farthest(point: IAutoMovieVector3): number {
  return Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
}
