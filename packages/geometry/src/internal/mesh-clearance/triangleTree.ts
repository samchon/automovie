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
  if (n <= LEAF_LIMIT) {
    const whole: number[] = emptyBounds();
    for (let i: number = 0; i < n; ++i) {
      const b: number[] = list[i]!.bounds;
      if (b[0]! < whole[0]!) whole[0] = b[0]!;
      if (b[1]! < whole[1]!) whole[1] = b[1]!;
      if (b[2]! > whole[2]!) whole[2] = b[2]!;
      if (b[3]! > whole[3]!) whole[3] = b[3]!;
    }
    return { type: "leaf", bounds: whole, triangles: list };
  }

  const boxes: Float64Array = new Float64Array(4 * n);
  const whole: number[] = emptyBounds();
  for (let i: number = 0; i < n; ++i) {
    const b: number[] = list[i]!.bounds;
    const off: number = 4 * i;
    const b0: number = b[0]!;
    const b1: number = b[1]!;
    const b2: number = b[2]!;
    const b3: number = b[3]!;
    boxes[off] = b0;
    boxes[off + 1] = b1;
    boxes[off + 2] = b2;
    boxes[off + 3] = b3;
    if (b0 < whole[0]!) whole[0] = b0;
    if (b1 < whole[1]!) whole[1] = b1;
    if (b2 > whole[2]!) whole[2] = b2;
    if (b3 > whole[3]!) whole[3] = b3;
  }

  const top: 0 | 1 = widest(whole);
  const keyTop: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i)
    keyTop[i] = boxes[4 * i + top]! / 4 + boxes[4 * i + top + 2]! / 4;
  const first: Int32Array = Int32Array.from(
    { length: n },
    (_: unknown, i: number): number => i,
  ).sort((a: number, b: number): number => keyTop[a]! - keyTop[b]! || a - b);

  // When both children of the root are leaves (9..16 triangles), no secondary
  // axis order or partition is ever needed.
  if (n <= 2 * LEAF_LIMIT) {
    const middle: number = Math.floor(n / 2);
    const lower: number[] = emptyBounds();
    const higher: number[] = emptyBounds();
    const leftTris: IProjectedClearanceTriangle[] = new Array<IProjectedClearanceTriangle>(middle);
    const rightTris: IProjectedClearanceTriangle[] = new Array<IProjectedClearanceTriangle>(n - middle);
    for (let i: number = 0; i < middle; ++i) {
      const id: number = first[i]!;
      widen(lower, boxes, id);
      leftTris[i] = list[id]!;
    }
    for (let i: number = middle; i < n; ++i) {
      const id: number = first[i]!;
      widen(higher, boxes, id);
      rightTris[i - middle] = list[id]!;
    }
    return {
      type: "branch",
      bounds: whole,
      children: [
        { type: "leaf", bounds: lower, triangles: leftTris },
        { type: "leaf", bounds: higher, triangles: rightTris },
      ],
    };
  }

  let keyOther: Float64Array | null = null;
  let upper: Uint8Array | null = null;
  let scratch: Int32Array | null = null;

  function ensureOtherKeys(): Float64Array {
    if (keyOther === null) {
      const otherAxis: 0 | 1 = top === 0 ? 1 : 0;
      keyOther = new Float64Array(n);
      for (let i: number = 0; i < n; ++i)
        keyOther[i] = boxes[4 * i + otherAxis]! / 4 + boxes[4 * i + otherAxis + 2]! / 4;
    }
    return keyOther;
  }

  /** Bring the lower half of a range before its upper one without changing either's order. */
  function divide(order: Int32Array, from: number, middle: number, to: number): void {
    let low: number = from;
    let high: number = middle;
    for (let i: number = from; i < to; ++i) {
      const id: number = order[i]!;
      scratch![upper![id] === 0 ? low++ : high++] = id;
    }
    order.set(scratch!.subarray(from, to), from);
  }

  function buildPaired(
    from: number,
    to: number,
    bounds: number[],
    orders: readonly [Int32Array, Int32Array],
  ): ITriangleTree {
    const axis: 0 | 1 = widest(bounds);
    const order: Int32Array = orders[axis];
    const middle: number = from + Math.floor((to - from) / 2);
    const lower: number[] = emptyBounds();
    const higher: number[] = emptyBounds();
    const splitLeft: boolean = middle - from > LEAF_LIMIT;
    const splitRight: boolean = to - middle > LEAF_LIMIT;
    const needDivide: boolean = splitLeft || splitRight;
    for (let i: number = from; i < to; ++i) {
      const id: number = order[i]!;
      if (needDivide) upper![id] = i < middle ? 0 : 1;
      widen(i < middle ? lower : higher, boxes, id);
    }
    if (needDivide) divide(orders[1 - axis]!, from, middle, to);
    return {
      type: "branch",
      bounds,
      children: [
        splitLeft
          ? buildPaired(from, middle, lower, orders)
          : {
              type: "leaf",
              bounds: lower,
              triangles: Array.from(
                order.subarray(from, middle),
                (id: number): IProjectedClearanceTriangle => list[id]!,
              ),
            },
        splitRight
          ? buildPaired(middle, to, higher, orders)
          : {
              type: "leaf",
              bounds: higher,
              triangles: Array.from(
                order.subarray(middle, to),
                (id: number): IProjectedClearanceTriangle => list[id]!,
              ),
            },
      ],
    };
  }

  function buildPrimary(
    from: number,
    to: number,
    bounds: number[],
  ): ITriangleTree {
    const axis: 0 | 1 = widest(bounds);
    if (axis !== top) {
      // First switch off the root's primary axis: materialize both tie-broken
      // orders on this subtree alone, preserving exact `(axis, 1-axis, id)` order.
      const otherKeys: Float64Array = ensureOtherKeys();
      const subLen: number = to - from;
      const slice: Int32Array = first.subarray(from, to);
      const primaryOrder: Int32Array = slice.slice().sort(
        (a: number, b: number): number =>
          keyTop[a]! - keyTop[b]! || otherKeys[a]! - otherKeys[b]! || a - b,
      );
      const secondaryOrder: Int32Array = slice.slice().sort(
        (a: number, b: number): number =>
          otherKeys[a]! - otherKeys[b]! || keyTop[a]! - keyTop[b]! || a - b,
      );
      upper ??= new Uint8Array(n);
      scratch ??= new Int32Array(subLen);
      if (scratch.length < subLen) scratch = new Int32Array(subLen);
      const orders: readonly [Int32Array, Int32Array] =
        top === 0 ? [primaryOrder, secondaryOrder] : [secondaryOrder, primaryOrder];
      return buildPaired(0, subLen, bounds, orders);
    }
    const middle: number = from + Math.floor((to - from) / 2);
    const lower: number[] = emptyBounds();
    const higher: number[] = emptyBounds();
    for (let i: number = from; i < middle; ++i) widen(lower, boxes, first[i]!);
    for (let i: number = middle; i < to; ++i) widen(higher, boxes, first[i]!);
    return {
      type: "branch",
      bounds,
      children: [
        middle - from > LEAF_LIMIT
          ? buildPrimary(from, middle, lower)
          : {
              type: "leaf",
              bounds: lower,
              triangles: Array.from(
                first.subarray(from, middle),
                (id: number): IProjectedClearanceTriangle => list[id]!,
              ),
            },
        to - middle > LEAF_LIMIT
          ? buildPrimary(middle, to, higher)
          : {
              type: "leaf",
              bounds: higher,
              triangles: Array.from(
                first.subarray(middle, to),
                (id: number): IProjectedClearanceTriangle => list[id]!,
              ),
            },
      ],
    };
  }
  return buildPrimary(0, n, whole);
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
