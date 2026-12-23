import { ACCESSOR_COMPONENTS } from "./ACCESSOR_COMPONENTS";
import { ACCESSOR_SHAPES } from "./ACCESSOR_SHAPES";
import type { IAccessorShape } from "./IAccessorShape";
import { accessorColumnByteLength } from "./accessorColumnByteLength";

/**
 * Compute glTF accessor element storage including matrix-column padding.
 */
export function accessorElementByteLength(
  componentType: number,
  shape: string,
): number {
  const { rows, columns }: IAccessorShape = ACCESSOR_SHAPES.get(shape)!;
  return (
    columns *
    accessorColumnByteLength(
      ACCESSOR_COMPONENTS.get(componentType)!.bytes,
      rows,
      columns,
    )
  );
}
