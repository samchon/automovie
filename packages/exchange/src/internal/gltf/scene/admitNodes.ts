import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";

/**
 * Checks the mesh and the skin that each node names.
 *
 * @param counts Lengths of the two lists.
 * @returns The nodes without a link that names nothing.
 */
export function admitNodes(
  values: readonly Record<string, unknown>[],
  counts: Readonly<Record<"mesh" | "skin", number>>,
  findings: IAutoMovieGltfInspection.IFinding[],
): Record<string, unknown>[] {
  return values.map(
    (node: Record<string, unknown>, index: number): Record<string, unknown> => {
      const kept: Record<string, unknown> = { ...node };
      for (const part of ["mesh", "skin"] as const) {
        const resolves: boolean = takePart(
          findings,
          (): boolean => {
            integerIndex(node[part], counts[part], `nodes[${index}].${part}`);
            return true;
          },
          false,
          "The node was read without it.",
        );
        if (!resolves) delete kept[part];
      }
      return kept;
    },
  );
}
