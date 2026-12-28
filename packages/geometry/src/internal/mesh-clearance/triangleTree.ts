import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";

/** Most triangles in a leaf. */
const LEAF_LIMIT: number = 8;

/**
 * Build a balanced index over projected triangles by widest-axis median.
 *
 * Eight triangles per leaf is a traversal cost choice, never a geometry sample count: every leaf
 * triangle still receives its own inclusive bounds test. Halved spans and quarter-coordinate
 * centre differences keep ordering arithmetic finite even when the full coordinate range would
 * overflow.
 *
 * A range is in the order of its axis, and triangles level on it stay in the order that they had
 * above it. That order comes from three sorts of the whole list, which each split only divides.
 */
export function triangleTree(
  list: IProjectedClearanceTriangle[],
): ITriangleTree | null {
  const n: number = list.length;
  if (n === 0) return null;
  const boxes: Float64Array = new Float64Array(4 * n);
  for (let i: number = 0; i < n; ++i) boxes.set(list[i]!.bounds, 4 * i);
  const whole: number[] = emptyBounds();
  for (let i: number = 0; i < n; ++i) widen(whole, boxes, i);
  if (n <= LEAF_LIMIT) return { type: "leaf", bounds: whole, triangles: list };

  const keys: readonly [Float64Array, Float64Array] = [
    new Float64Array(n),
    new Float64Array(n),
  ];
  for (let i: number = 0; i < n; ++i)
    for (let axis: number = 0; axis < 2; ++axis)
      keys[axis]![i] = boxes[4 * i + axis]! / 4 + boxes[4 * i + axis + 2]! / 4;
  const sorted = (axis: 0 | 1, ties: boolean): Int32Array => {
    const main: Float64Array = keys[axis];
    const other: Float64Array = keys[1 - axis]!;
    return Int32Array.from({ length: n }, (_: unknown, i: number): number => i).sort(
      (a: number, b: number): number =>
        main[a]! - main[b]! || (ties ? other[a]! - other[b]! : 0) || a - b,
    );
  };
  const top: 0 | 1 = widest(whole);
  // While every split above went along the first axis, level triangles keep the list's own order.
  // Below the first split along the other axis they keep the order of the axis before.
  const first: Int32Array = sorted(top, false);
  const orders: readonly [Int32Array, Int32Array] = [sorted(0, true), sorted(1, true)];
  const upper: Uint8Array = new Uint8Array(n);
  const scratch: Int32Array = new Int32Array(n);

  /** Bring the lower half of a range before its upper one without changing either's order. */
  function divide(order: Int32Array, from: number, middle: number, to: number): void {
    let low: number = from;
    let high: number = middle;
    for (let i: number = from; i < to; ++i) {
      const id: number = order[i]!;
      scratch[upper[id] === 0 ? low++ : high++] = id;
    }
    order.set(scratch.subarray(from, to), from);
  }

  function build(
    from: number,
    to: number,
    bounds: number[],
    above: Int32Array,
  ): ITriangleTree {
    if (to - from <= LEAF_LIMIT)
      return {
        type: "leaf",
        bounds,
        triangles: Array.from(
          above.subarray(from, to),
          (id: number): IProjectedClearanceTriangle => list[id]!,
        ),
      };
    const axis: 0 | 1 = widest(bounds);
    const order: Int32Array = above === first && axis === top ? first : orders[axis];
    const middle: number = from + Math.floor((to - from) / 2);
    const lower: number[] = emptyBounds();
    const higher: number[] = emptyBounds();
    for (let i: number = from; i < to; ++i) {
      const id: number = order[i]!;
      upper[id] = i < middle ? 0 : 1;
      widen(i < middle ? lower : higher, boxes, id);
    }
    // Both nonempty children follow from length > 8 and the interior median.
    for (const other of orders) if (other !== order) divide(other, from, middle, to);
    return {
      type: "branch",
      bounds,
      children: [
        build(from, middle, lower, order),
        build(middle, to, higher, order),
      ],
    };
  }
  return build(0, n, whole, first);
}

function emptyBounds(): number[] {
  return [Infinity, Infinity, -Infinity, -Infinity];
}

function widen(bounds: number[], boxes: Float64Array, id: number): void {
  for (let axis: number = 0; axis < 2; ++axis) {
    bounds[axis] = Math.min(bounds[axis]!, boxes[4 * id + axis]!);
    bounds[axis + 2] = Math.max(bounds[axis + 2]!, boxes[4 * id + axis + 2]!);
  }
}

function widest(bounds: readonly number[]): 0 | 1 {
  return bounds[2]! / 2 - bounds[0]! / 2 >= bounds[3]! / 2 - bounds[1]! / 2 ? 0 : 1;
}
