import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import { boundClipTurns } from "./boundClipTurns";
import { constantClipTrack } from "./constantClipTrack";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipTurning } from "./measureClipTurning";
import { wantClipAttitudes } from "./wantClipAttitudes";

/**
 * Check each continuous piece after all contact seconds are known. Even
 * adjacent keys need a check. Recompute the rates after subdivision and
 * keep the same check for any wider interval proposed during reduction.
 */
export function guardClipTurns(
  initial: readonly IClipFrame[], read: ClipFrameReader, joint: IClipJoint, links: readonly IClipLink[],
  compared: IClipFrame, axes: IAutoMovieQuaternion, repeat: boolean, angle: number,
  reflections?: ReadonlySet<number>,
) {
  const path: IClipLink[] = [];
  const cuts = new Set<number>();
  for (let i = joint.sources[1]; i >= 0; i = links[i]!.parent) {
    const link = links[i]!;
    for (const track of [link.rotation, link.scale]) {
      if (track?.interpolation !== "step") continue;
      for (const t of track.times) cuts.add(t);
    }
    if (link.rotation && !constantClipTrack(link.rotation)) path.push(link);
  }
  if (!path.some(({ rotation }) => rotation?.interpolation !== "step"))
    return { frames: initial, unresolved: false, fits: undefined };
  if (joint.share < 1) return { frames: initial, unresolved: true, fits: undefined };
  const radians = M.radians(angle);
  let unresolved = false;
  let remaining = 4096 + initial.length;
  const node = (frame: IClipFrame): INode => ({
    frame, turn: wantClipAttitudes(joint, [frame], compared, axes)[0]!,
    before: undefined, after: undefined, speed: undefined, piece: undefined,
  });
  const order = initial.map(node);
  const first = order[0]!;
  const last = order.at(-1)!;
  for (const [i, current] of order.entries()) {
    current.before = order[i - 1];
    current.after = order[i + 1];
  }
  // The rate depends on at most two neighbours on either side. Over
  // the seam use the same two differences as the complete recording.
  const rate = (current: INode) => {
    if (current.speed) return current.speed;
    const seam = repeat && (current === first || current === last) &&
      first.after !== last && !first.frame.jumps && !last.before!.frame.jumps;
    const window = seam ? [first, first.after!, last.before!, last]
      : [current.before?.before, current.before, current, current.after, current.after?.after]
        .filter((n) => n !== undefined);
    const i = window.indexOf(current);
    current.speed = measureClipTurning((j) => window[j]!.turn, i,
      findClipNeighbours(window.map((n) => n.frame), i, seam));
    return current.speed;
  };
  const build = (current: INode) => {
    const next = current.after!;
    const end = next.frame.time;
    if (current.frame.jumps) {
      if (reflections?.has(end)) return null;
      if (cuts.has(end)) {
        const incoming = read(end, false, current.frame.time);
        const turn = wantClipAttitudes(joint, [incoming], compared, axes)[0]!;
        if (Q.angle(turn, next.turn) > 0) return null;
      }
    }
    return boundClipTurns(path, axes, current.frame, end, current.turn);
  };
  const accepts = (from: INode, to: INode, current: INode): boolean => {
    if (current.piece === undefined) current.piece = build(current);
    if (!current.piece) return true;
    // The sign of a half-turn tie depends on the preceding retained key.
    if (Q.dot(from.turn, to.turn) === 0) return false;
    const begin = from.frame.time;
    const span = to.frame.time - begin;
    const accepted = current.piece(from.turn, to.turn, rate(from), rate(to), span,
      (current.frame.time - begin) / span, (current.after!.frame.time - begin) / span, radians);
    if (accepted === undefined) unresolved = true;
    return accepted ?? to === from.after;
  };
  let dirty = new Set(order.slice(0, -1));
  while (dirty.size) {
    const split: INode[] = [];
    for (const current of dirty) {
      if (accepts(current, current.after!, current)) continue;
      const a = current.frame.time;
      const b = current.after!.frame.time;
      const middle = a + (b - a) / 2;
      if (middle <= a || middle >= b || remaining <= 0) unresolved = true;
      else {
        --remaining;
        split.push(current);
      }
    }
    dirty = new Set();
    const invalidate = (n: INode | undefined): void => {
      if (!n) return;
      n.speed = undefined;
      if (n.before) dirty.add(n.before);
      if (n.after) dirty.add(n);
    };
    // Finish the whole round with the old rates before inserting its keys.
    for (const left of split) {
      const right = left.after!;
      const t = left.frame.time + (right.frame.time - left.frame.time) / 2;
      const middle = node(read(t, left.frame.jumps));
      if (left.frame.jumps) left.frame = { ...left.frame, jumps: false };
      left.piece = undefined;
      left.after = middle;
      right.before = middle;
      middle.before = left;
      middle.after = right;
      for (const n of [left.before, left, middle, right, right.after]) invalidate(n);
      if (repeat && (left === first || right === last)) {
        invalidate(first);
        invalidate(last);
      }
    }
  }
  order.length = 0;
  for (let n: INode | undefined = first; n; n = n.after) order.push(n);
  const fits = (from: number, to: number, i: number) => accepts(order[from]!, order[to]!, order[i]!);
  return { frames: order.map(({ frame }) => frame), unresolved, fits };
}

interface INode {
  frame: IClipFrame;
  readonly turn: IAutoMovieQuaternion;
  before: INode | undefined;
  after: INode | undefined;
  speed: ReturnType<typeof measureClipTurning> | undefined;
  piece: ReturnType<typeof boundClipTurns> | null | undefined;
}
