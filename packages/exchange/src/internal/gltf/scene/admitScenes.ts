import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { optionalArray } from "../properties/optionalArray";

/**
 * Tells every root of a scene that is none, and a selected scene that is absent.
 *
 * Nothing else reads the scenes, so nothing is left out. Separate scenes may share a
 * root.
 */
export function admitScenes(
  selected: unknown,
  scenes: readonly Record<string, unknown>[],
  parentByIndex: readonly (number | undefined)[],
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  const consequence: string = "Every node was read, whatever the scenes list.";
  function check(read: () => void): void {
    takePart(findings, read, undefined, consequence);
  }
  check((): void => integerIndex(selected, scenes.length, "scene"));
  scenes.forEach((scene: Record<string, unknown>, index: number): void => {
    const path: string = `scenes[${index}].nodes`;
    const seen: Set<unknown> = new Set<unknown>();
    check((): void =>
      optionalArray(scene.nodes, path).forEach(
        (root: unknown, place: number): void =>
          check((): void => {
            const at: string = `${path}[${place}]`;
            integerIndex(root, parentByIndex.length, at, true);
            if (seen.has(root))
              throw new ImportFault(at, `It repeats the root nodes[${root as number}].`);
            seen.add(root);
            if (parentByIndex[root as number] !== undefined)
              throw new ImportFault(
                at,
                `nodes[${root as number}] has a parent and is no root.`,
              );
          }),
      ),
    );
  });
}
