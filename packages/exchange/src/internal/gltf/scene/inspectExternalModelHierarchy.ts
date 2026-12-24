import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { optionalArray } from "../properties/optionalArray";

/**
 * Reads the parent of every node as an acyclic forest.
 *
 * A node keeps the first parent that lists it. A loop is opened at the node where a
 * walk upward meets it again, which then is a root. Findings name both.
 */
export function inspectExternalModelHierarchy(
  values: unknown[],
  findings: IAutoMovieGltfInspection.IFinding[],
): Array<number | undefined> {
  const parentByIndex: Array<number | undefined> = new Array<
    number | undefined
  >(values.length);
  values.forEach((value: unknown, parentIndex: number): void => {
    const path: string = `nodes[${parentIndex}].children`;
    takePart(
      findings,
      (): unknown[] =>
        optionalArray(object(value, `nodes[${parentIndex}]`).children, path),
      [],
      "The node was read without children.",
    ).forEach((child: unknown, place: number): void =>
      takePart(
        findings,
        (): void => {
          const at: string = `${path}[${place}]`;
          integerIndex(child, values.length, at, true);
          const previous: number | undefined = parentByIndex[child as number];
          if (previous !== undefined)
            throw new ImportFault(
              at,
              `nodes[${child as number}] already is a child of nodes[${previous}].`,
            );
          parentByIndex[child as number] = parentIndex;
        },
        undefined,
        "The link was ignored.",
      ),
    );
  });

  // 0 = unvisited, 1 = on the current walk, 2 = proven to reach a root.
  const state: Uint8Array = new Uint8Array(values.length);
  for (let start: number = 0; start < values.length; ++start) {
    if (state[start] !== 0) continue;
    const path: number[] = [];
    let index: number | undefined = start;
    while (index !== undefined && state[index] === 0) {
      state[index] = 1;
      path.push(index);
      index = parentByIndex[index];
    }
    if (index !== undefined && state[index] === 1) {
      findings.push({
        path: `nodes[${index}]`,
        reason: `The node lies below itself through nodes[${parentByIndex[index]!}]. It was read as a root.`,
      });
      parentByIndex[index] = undefined;
    }
    for (const entry of path) state[entry] = 2;
  }
  return parentByIndex;
}
