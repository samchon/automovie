import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../properties/integerIndex";
import { nonNegativeInteger } from "../properties/nonNegativeInteger";
import { positiveInteger } from "../properties/positiveInteger";
import { ACCESSOR_COMPONENTS } from "./ACCESSOR_COMPONENTS";
import { ACCESSOR_SHAPES } from "./ACCESSOR_SHAPES";
import { validateAccessorRange } from "./validateAccessorRange";
import { validateSparseAccessor } from "./validateSparseAccessor";

/**
 * Checks the storage of every accessor.
 *
 * @returns The records in source order, with `null` for one that cannot be read. A
 *   view without bytes gives no finding here, because its own told the loss.
 */
export function admitAccessors(
  values: readonly Record<string, unknown>[],
  bufferViews: unknown[],
  findings: IAutoMovieGltfInspection.IFinding[],
): (Record<string, unknown> | null)[] {
  return values.map(
    (
      accessor: Record<string, unknown>,
      index: number,
    ): Record<string, unknown> | null =>
      takePart(
        findings,
        (): Record<string, unknown> | null => {
          const path: string = `accessors[${index}]`;
          integerIndex(
            accessor.bufferView,
            bufferViews.length,
            `${path}.bufferView`,
          );
          positiveInteger(accessor.count, `${path}.count`);
          nonNegativeInteger(accessor.byteOffset ?? 0, `${path}.byteOffset`);
          if (
            typeof accessor.componentType !== "number" ||
            ACCESSOR_COMPONENTS.has(accessor.componentType) === false ||
            typeof accessor.type !== "string" ||
            ACCESSOR_SHAPES.has(accessor.type) === false
          )
            throw new ImportFault(
              path,
              `glTF has no accessor of the type ${JSON.stringify(accessor.type)} with the component type ${JSON.stringify(accessor.componentType)}.`,
            );
          if (
            accessor.bufferView !== undefined &&
            bufferViews[accessor.bufferView as number] === null
          )
            return null;
          validateAccessorRange(accessor, index, bufferViews);
          validateSparseAccessor(accessor, index, bufferViews);
          return accessor;
        },
        null,
        "The accessor was not read.",
      ),
  );
}
