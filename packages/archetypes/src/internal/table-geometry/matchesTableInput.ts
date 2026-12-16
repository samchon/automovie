import type { ITableDraw } from "./ITableDraw";
import { tableSolidArm } from "./tableSolidArm";

/**
 * Layout depends on the structural arm and slab bounds. Mass scales only the tensor.
 *
 * Kinds that share an arm, such as a dining table and a desk, declare the same
 * solids, so their top face, mass layout and centre agree at equal bounds.
 */
export function matchesTableInput(
  fact: "layout" | "properties",
  left: ITableDraw,
  right: ITableDraw,
): boolean {
  return tableSolidArm(left.kind) === tableSolidArm(right.kind) &&
    Object.is(left.height, right.height) &&
    Object.is(left.length, right.length) &&
    Object.is(left.depth, right.depth) &&
    (fact === "layout" || Object.is(left.mass, right.mass));
}
