import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { requiredArray } from "../properties/requiredArray";

/**
 * Checks the joints of every skin.
 *
 * @param nodes Number of nodes in the file.
 * @returns The skins with -1 in place of a joint that is no node, so that every
 *   other joint keeps the place by which vertices name it.
 */
export function admitSkins(
  values: readonly Record<string, unknown>[],
  nodes: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): Record<string, unknown>[] {
  return values.map(
    (skin: Record<string, unknown>, index: number): Record<string, unknown> => {
      const path: string = `skins[${index}].joints`;
      const joints: unknown[] = takePart(
        findings,
        (): unknown[] => {
          const listed: unknown[] = requiredArray(skin.joints, path);
          if (listed.length === 0)
            throw new ImportFault(path, "The list is empty.");
          return listed;
        },
        [],
        "The skin moves nothing.",
      );
      return {
        ...skin,
        joints: joints.map((joint: unknown, place: number): number =>
          takePart(
            findings,
            (): number => {
              integerIndex(joint, nodes, `${path}[${place}]`, true);
              return joint as number;
            },
            -1,
            "What the joint moves stays.",
          ),
        ),
      };
    },
  );
}
