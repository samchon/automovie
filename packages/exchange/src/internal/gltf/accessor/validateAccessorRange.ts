import { ImportFault } from "../../fault/ImportFault";
import { formatCount } from "../../text/formatCount";
import { object } from "../properties/object";
import { accessorElementByteLength } from "./accessorElementByteLength";

/**
 * Admits one glTF accessor's dense byte range.
 *
 * Stride must span one padded element and the final element must fit the view.
 * Without a view the elements are zeros, which need no range.
 */
export function validateAccessorRange(
  accessor: Record<string, unknown>,
  index: number,
  bufferViews: unknown[],
): void {
  if (accessor.bufferView === undefined) return;
  const view: Record<string, unknown> = object(
    bufferViews[accessor.bufferView as number],
    `bufferViews[${accessor.bufferView as number}]`,
  );
  const element: number = accessorElementByteLength(
    accessor.componentType as number,
    accessor.type as string,
  );
  const stride: number = (view.byteStride as number | undefined) ?? element;
  if (stride < element)
    throw new ImportFault(
      `accessors[${index}]`,
      `An element takes ${formatCount(element, "byte")}, more than the byteStride ${stride} of its view.`,
    );
  const offset: number = (accessor.byteOffset as number | undefined) ?? 0;
  const count: number = accessor.count as number;
  const end: number = offset + (count - 1) * stride + element;
  if (end > (view.byteLength as number))
    throw new ImportFault(
      `accessors[${index}]`,
      `It needs ${formatCount(end, "byte")} of a view with ${formatCount(view.byteLength as number, "byte")}.`,
    );
}
