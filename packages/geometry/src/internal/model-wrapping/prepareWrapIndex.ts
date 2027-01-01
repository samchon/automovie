import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";

/**
 * Bound contiguous ranges of supports in declaration order. A correction
 * can move a bar during a visit, so test each remaining range against
 * the current endpoints. A negative index marks the end of the walk.
 *
 * @param parts Collect the same cores for workspace sizing in declaration order.
 */
export function prepareWrapIndex(bodies: readonly ISurfaceGapBody[], parts: ISeparationCore[]): {
  readonly body: (cursor: number) => number;
  readonly next: (
    cursor: number, fx: number, fy: number, fz: number,
    tx: number, ty: number, tz: number, gap: number,
  ) => number;
} {
  const boxes: IBox[] = [];
  if (bodies.length) build(0, bodies.length);
  return {
    body: (cursor) => boxes[cursor]!.index,
    next: (cursor, fx, fy, fz, tx, ty, tz, gap) => {
      const x0: number = Math.min(fx, tx);
      const x1: number = Math.max(fx, tx);
      const y0: number = Math.min(fy, ty);
      const y1: number = Math.max(fy, ty);
      const z0: number = Math.min(fz, tz);
      const z1: number = Math.max(fz, tz);
      while (cursor < boxes.length) {
        const box: IBox = boxes[cursor]!;
        // Strict comparison with a representable endpoint also admits
        // equality when the summed upper bound has rounded down.
        if (x1 + gap < box.x0 || box.x1 + gap < x0 ||
            y1 + gap < box.y0 || box.y1 + gap < y0 ||
            z1 + gap < box.z0 || box.z1 + gap < z0) {
          cursor = box.skip;
        } else if (box.index >= 0) return cursor;
        else ++cursor;
      }
      return -1;
    },
  };

  function build(first: number, end: number): IBox {
    const at: number = boxes.length;
    const skip: number = at + 2 * (end - first) - 1;
    if (end === first + 1) {
      const { centre, reach, cores, nodes, frame, local, holds, spread } = bodies[first]!;
      let bounded = frame === undefined && local === undefined && holds === "nothing" &&
        spread === 0 && nodes.length >= 8 && cores !== null && cores.length > 0;
      if (cores)
        for (const core of cores) {
          parts.push(core);
          if (core.disc !== null) bounded = false;
        }
      // Convex parts without discs already have outward link-space bounds
      // including the growth radius and turn error. Other bodies can have
      // projected disc radii or a mesh-local tree. Keep their link ball.
      const box: IBox = bounded ? {
        index: first, skip,
        x0: nodes[0]!, x1: nodes[3]!,
        y0: nodes[1]!, y1: nodes[4]!,
        z0: nodes[2]!, z1: nodes[5]!,
      } : {
        index: first, skip,
        x0: lower(centre[0]! - reach), x1: upper(centre[0]! + reach),
        y0: lower(centre[1]! - reach), y1: upper(centre[1]! + reach),
        z0: lower(centre[2]! - reach), z1: upper(centre[2]! + reach),
      };
      boxes.push(box);
      return box;
    }
    ++boxes.length;
    const middle: number = first + Math.floor((end - first) / 2);
    const left: IBox = build(first, middle);
    const right: IBox = build(middle, end);
    const box: IBox = {
      index: -1, skip,
      x0: Math.min(left.x0, right.x0), x1: Math.max(left.x1, right.x1),
      y0: Math.min(left.y0, right.y0), y1: Math.max(left.y1, right.y1),
      z0: Math.min(left.z0, right.z0), z1: Math.max(left.z1, right.z1),
    };
    boxes[at] = box;
    return box;
  }
}

interface IBox {
  readonly index: number;
  readonly skip: number;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly z0: number;
  readonly z1: number;
}

// A ball may extend beyond the largest representable coordinate.
function lower(value: number): number {
  return value <= -Number.MAX_VALUE ? -Infinity : adjacentFloat64(value, false);
}

function upper(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}
