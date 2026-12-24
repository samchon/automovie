import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IFrameWay } from "./IFrameWay";
import { piecesDuring } from "./piecesDuring";

/**
 * List the links that carry a frame over an interval, or say why it cannot be told.
 *
 * A frame that is placed in another one by a fixed transform hangs on the same links. A
 * body that another one holds hangs on the link of the holder that its relation names.
 */
export function frameWay(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  frame: IAutoMovieResolvedFrame,
  interval: IAutoMovieMotionInterval,
): IFrameWay | string {
  if (frame.type === "loose")
    return `The frame follows a loose part of ${staging.bodies[frame.body]!.id}, whose movement is not bounded.`;
  if (frame.type === "derived") {
    const { rule } = frame;
    if (rule.type !== "offset" || rule.scatter !== undefined)
      return `The frame is found by the rule "${rule.type}", whose rates have no bound yet.`;
    const from: IFrameWay | string = frameWay(staging, pieces, frame.of[0]!, interval);
    if (typeof from === "string") return from;
    const shift: number = Math.hypot(rule.shift?.x ?? 0, rule.shift?.y ?? 0, rule.shift?.z ?? 0);
    return { ...from, tail: from.tail + AutoMovieGeometryVector3.length(rule.by.position) + shift };
  }
  if (frame.body < 0) return { nodes: [], base: frame.transform.position, tail: 0 };

  const { rig } = staging.bodies[frame.body]!;
  const nodes: IFrameWay.INode[] = [];
  for (let link: number = frame.link; link >= 0; link = rig.links[link]!.parent)
    nodes.unshift({ body: frame.body, link });
  const tail: number = AutoMovieGeometryVector3.length(frame.transform.position);
  const base = { x: 0, y: 0, z: 0 };

  const holder: number = piecesDuring(pieces, frame.body, interval)?.holder ?? -1;
  if (holder < 0) return { nodes, base, tail };
  const own = (one: IAutoMovieResolvedFrame): boolean =>
    one.type === "derived" ? one.of.some(own) : one.body === frame.body;
  const held: IAutoMovieResolvedFrame | undefined = staging.statements[holder]!.frames
    .slice(0, 2)
    .find((one: IAutoMovieResolvedFrame): boolean => !own(one));
  if (held === undefined)
    return `Relation ${holder} joins ${staging.bodies[frame.body]!.id} to itself, so it does not carry its root.`;
  const before: IFrameWay | string = frameWay(staging, pieces, held, interval);
  return typeof before === "string" ? before : { nodes: [...before.nodes, ...nodes], base, tail };
}
