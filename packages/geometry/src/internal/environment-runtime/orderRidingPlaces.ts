import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";
import type { IRidingPlaceTree } from "./IRidingPlaceTree";

/**
 * Resolve the parent-before-child evaluation order of a riding-place hierarchy
 * of arbitrary nesting depth (#8811) using an iterative explicit stack (O(V)
 * time, O(1) cycle index lookup, zero recursion stack risk).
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
  const stack: IRidingPlaceNode[] = [];
  const stackIndex = new Map<string, number>();
  const order: IRidingPlaceNode[] = [];
  const cycles: (readonly string[])[] = [];
  const reportedCycleKeys = new Set<string>();

  for (const start of byId.values()) {
    if ((mark.get(start.id) ?? 0) !== 0) continue;

    let current: IRidingPlaceNode | undefined = start;
    let outcome: 2 | 3 = 2;

    while (current !== undefined) {
      const state = mark.get(current.id) ?? 0;
      if (state === 2 || state === 3) {
        outcome = state;
        break;
      }
      if (state === 1) {
        const cycleStart: number = stackIndex.get(current.id)!;
        const members: readonly string[] = stack
          .slice(cycleStart)
          .map((item) => item.id);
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
        outcome = 3;
        break;
      }

      mark.set(current.id, 1);
      stackIndex.set(current.id, stack.length);
      stack.push(current);

      if (current.parent === null) {
        outcome = 2;
        break;
      }
      const parentNode: IRidingPlaceNode | undefined = byId.get(current.parent);
      if (!parentNode) {
        faults.push(
          new EnvironmentFault(
            ["places", current.id, "parent"],
            `Riding place "${current.id}" references missing parent "${current.parent}"`,
          ),
        );
        outcome = 3;
        break;
      }
      current = parentNode;
    }

    while (stack.length > 0) {
      const resolved = stack.pop()!;
      stackIndex.delete(resolved.id);
      mark.set(resolved.id, outcome);
      if (outcome === 2) {
        order.push(resolved);
      }
    }
  }

  return { order, cycles, faults };
}
