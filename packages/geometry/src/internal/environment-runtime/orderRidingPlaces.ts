import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";
import type { IRidingPlaceTree } from "./IRidingPlaceTree";

/**
 * Resolve the parent-before-child evaluation order of a riding-place hierarchy
 * of arbitrary nesting depth (#8811).
 *
 * Every dependency cycle is reported once with all of its member ids, and every
 * place outside the cycle (and not descending from one) remains intact in order.
 */
export function orderRidingPlaces(
  nodes: readonly IRidingPlaceNode[],
): IRidingPlaceTree {
  const byId = new Map<string, IRidingPlaceNode>();
  const faults: EnvironmentFault[] = [];
  for (const node of nodes) {
    if (byId.has(node.id)) {
      faults.push(
        new EnvironmentFault(
          ["places", node.id],
          `Duplicate riding place id "${node.id}"`,
        ),
      );
      continue;
    }
    byId.set(node.id, node);
  }

  // 0 = unvisited, 1 = visiting (on stack), 2 = resolved valid, 3 = invalid (cycle or missing parent)
  const mark = new Map<string, 0 | 1 | 2 | 3>();
  const stack: string[] = [];
  const order: IRidingPlaceNode[] = [];
  const cycles: (readonly string[])[] = [];
  const reportedCycleKeys = new Set<string>();

  for (const node of byId.values()) {
    visit(node);
  }

  return { order, cycles, faults };

  function visit(node: IRidingPlaceNode): 2 | 3 {
    const state = mark.get(node.id) ?? 0;
    if (state === 2 || state === 3) return state;
    if (state === 1) {
      const start: number = stack.indexOf(node.id);
      const members: readonly string[] = stack.slice(start);
      const canonicalKey: string = [...members].sort(compareCodeUnits).join("\0");
      if (!reportedCycleKeys.has(canonicalKey)) {
        reportedCycleKeys.add(canonicalKey);
        cycles.push(members);
        faults.push(
          new EnvironmentFault(
            ["places", members[0]!],
            `Riding place cycle involving: ${members.join(" -> ")}`,
          ),
        );
      }
      return 3;
    }

    mark.set(node.id, 1);
    stack.push(node.id);

    let result: 2 | 3 = 2;
    if (node.parent !== null) {
      const parentNode: IRidingPlaceNode | undefined = byId.get(node.parent);
      if (!parentNode) {
        faults.push(
          new EnvironmentFault(
            ["places", node.id, "parent"],
            `Riding place "${node.id}" references missing parent "${node.parent}"`,
          ),
        );
        result = 3;
      } else if (visit(parentNode) === 3) {
        result = 3;
      }
    }

    stack.pop();
    mark.set(node.id, result);
    if (result === 2) {
      order.push(node);
    }
    return result;
  }
}
