import type {
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import type { IServiceRun } from "../service-geometry/IServiceRun";
import { prepareServiceRun } from "../service-geometry/prepareServiceRun";
import {
  serviceMaintenanceBounds,
} from "../service-geometry/serviceMaintenanceBounds";
import {
  serviceSegmentClashes,
} from "../service-geometry/serviceSegmentClashes";
import {
  serviceSegmentSpanBounds,
} from "../service-geometry/serviceSegmentSpanBounds";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { createSurfaceGapWorkspace } from "../surface-gap/createSurfaceGapWorkspace";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import { boxCorners } from "../vectors/vector3";

const WORLD: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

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
      // The boxes only spare the measurement of stretches that are far away.
      const near: number[] = bounds(segment).flatMap((
        span: IAutoMoviePropBox,
        at: number,
      ): number[] =>
        propBoundsOverlap(envelope, span) ? [at] : []);
      if (near.length === 0) continue;
      const { spans }: IServiceRun = prepareServiceRun(segment, bounds(segment), [undefined, undefined]);
      const room: ISurfaceGapBody =
        prepareSurfaceGap({ kind: "points", parts: [boxCorners(envelope.min, envelope.max)], radius: 0, disc: null }).value!;
      const slack: number = weldDistance(Math.max(...segment.route.map(farthest)));
      const work = createSurfaceGapWorkspace([room, ...spans]);
      const gap: ISurfaceGap = createSurfaceGap();
      const enters: boolean = near.some((at: number): boolean =>
        readSurfaceGap(room, WORLD, spans[at]!, WORLD, 0, work, gap) && gap.distance < -slack);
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
