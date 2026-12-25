import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { accessorAt } from "../accessor/accessorAt";
import { object } from "../properties/object";
import { requiredArray } from "../properties/requiredArray";

/**
 * Checks which primitives of every mesh can show something.
 *
 * @returns The meshes with `null` in place of a primitive without positions.
 */
export function admitMeshes(
  values: readonly Record<string, unknown>[],
  accessors: readonly unknown[],
  findings: IAutoMovieGltfInspection.IFinding[],
): Record<string, unknown>[] {
  return values.map(
    (mesh: Record<string, unknown>, index: number): Record<string, unknown> => {
      const path: string = `meshes[${index}].primitives`;
      const primitives: unknown[] = takePart(
        findings,
        (): unknown[] => {
          const listed: unknown[] = requiredArray(mesh.primitives, path);
          if (listed.length === 0)
            throw new ImportFault(path, "The list is empty.");
          return listed;
        },
        [],
        "The mesh shows nothing.",
      );
      return {
        ...mesh,
        primitives: primitives.map(
          (value: unknown, place: number): Record<string, unknown> | null =>
            takePart(
              findings,
              (): Record<string, unknown> => {
                const at: string = `${path}[${place}]`;
                const primitive: Record<string, unknown> = object(value, at);
                accessorAt(
                  accessors,
                  object(primitive.attributes, `${at}.attributes`).POSITION,
                  `${at}.attributes.POSITION`,
                );
                if (primitive.indices !== undefined)
                  accessorAt(accessors, primitive.indices, `${at}.indices`);
                return primitive;
              },
              null,
              "The primitive shows nothing.",
            ),
        ),
      };
    },
  );
}
