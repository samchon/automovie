import { nameOf } from "./nameOf";
import { rewriteData } from "./rewriteData";

/**
 * Turn round every list whose members have names. The levels of a building keep their
 * order, which states how they lie on each other.
 */
export function reorderMembers<T>(declaration: T): T {
  return rewriteData(declaration, (node, path) =>
    Array.isArray(node) &&
    path.at(-1) !== "levels" &&
    node.every((member) => nameOf(member) !== undefined)
      ? [...node].reverse()
      : node,
  );
}
