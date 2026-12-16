import type { ITableDraw } from "./ITableDraw";

/** Layout depends on the support branch and slab bounds. Mass scales only the tensor. */
export function matchesTableInput(
  fact: "layout" | "properties",
  left: ITableDraw,
  right: ITableDraw,
): boolean {
  return left.kind === right.kind &&
    Object.is(left.height, right.height) &&
    Object.is(left.length, right.length) &&
    Object.is(left.depth, right.depth) &&
    (fact === "layout" || Object.is(left.mass, right.mass));
}
