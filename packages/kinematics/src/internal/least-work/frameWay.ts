import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IFrameWay } from "./IFrameWay";
import { carryingFrame } from "./carryingFrame";
import { piecesDuring } from "./piecesDuring";

/**
 * List the links that carry a frame of a link over an interval, or say why it cannot be
 * told.
 *
 * A body that another one holds hangs on the link of the holder that its relation names.
 */
export function frameWay(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  frame: IAutoMovieResolvedFrameFixed,
  interval: IAutoMovieMotionInterval,
): IFrameWay | string {
  if (frame.body < 0)
    return { nodes: [], base: frame.transform.position, tail: 0 };

  const { rig } = staging.bodies[frame.body]!;
  const nodes: IFrameWay.INode[] = [];
  for (let link: number = frame.link; link >= 0; link = rig.links[link]!.parent)
    nodes.unshift({ body: frame.body, link });
  const tail: number = AutoMovieGeometryVector3.length(
    frame.transform.position,
  );
  const base = { x: 0, y: 0, z: 0 };

  const holder: number = piecesDuring(pieces, frame.body, interval)?.holder ??
    -1;
  if (holder < 0) return { nodes, base, tail };
  const held: IAutoMovieResolvedFrameFixed | null = carryingFrame(
    staging,
    holder,
    frame.body,
  );
  if (held === null)
    return `Relation ${holder} names no link that carries ${staging.bodies[frame.body]!.id}.`;
  const before: IFrameWay | string = frameWay(staging, pieces, held, interval);
  return typeof before === "string"
    ? before
    : { nodes: [...before.nodes, ...nodes], base, tail };
}
