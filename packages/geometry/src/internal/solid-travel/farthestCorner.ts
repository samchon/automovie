import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";

/**
 * Tell how far the corners of a body reach along a direction, both in its own axes, without its radius,
 * disc and spread. The walk leaves out each box of the tree that ends before a corner that was read.
 *
 * @param near Receives where the corners begin that lie within `slack` of the farthest one. A slack
 *   that holds the rounding of the products keeps the farthest one in exact numbers among them.
 */
export function farthestCorner(
  body: ISurfaceGapBody,
  x: number,
  y: number,
  z: number,
  near: number[] | null = null,
  slack: number = 0,
): number {
  const core: ISeparationCore | undefined = body.cores?.[0];
  const points: Float64Array = core ? core.vertices : body.corners;
  const { nodes } = body;
  let most: number = -Infinity;
  if (core) take(0, points.length);
  else visit(0, Infinity);
  if (near) {
    let count: number = 0;
    for (const at of near) if (heightOf(at) >= most - slack) near[count++] = at;
    near.length = count;
  }
  return most;

  function heightOf(at: number): number {
    return points[at]! * x + points[at + 1]! * y + points[at + 2]! * z;
  }

  function take(from: number, to: number): void {
    for (let i: number = from; i < to; i += 3) {
      const height: number = heightOf(i);
      if (near && height >= most - slack) near.push(i);
      most = Math.max(most, height);
    }
  }

  function visit(node: number, end: number): void {
    if (near ? end < most - slack : end <= most) return;
    const first: number = nodes[8 * node + 6]!;
    const count: number = nodes[8 * node + 7]!;
    if (count > 0) return take(9 * first, 9 * (first + count));
    const one: number = boxAlong(node + 1);
    const two: number = boxAlong(first);
    if (one >= two) {
      visit(node + 1, one);
      visit(first, two);
    } else {
      visit(first, two);
      visit(node + 1, one);
    }
  }

  /** The products and sums are those of a corner, so rounding keeps the box beyond each of its corners. */
  function boxAlong(node: number): number {
    const at: number = 8 * node;
    return nodes[x > 0 ? at + 3 : at]! * x + nodes[y > 0 ? at + 4 : at + 1]! * y + nodes[z > 0 ? at + 5 : at + 2]! * z;
  }
}
