import type { Accessor } from "@gltf-transform/core";

/**
 * Copies resident accessor values in element order.
 *
 * Applies glTF integer normalization only to normalized accessors. Returns
 * `null` when the array is absent.
 */
export function accessorValues(accessor: Accessor): number[] | null {
  const array: ReturnType<Accessor["getArray"]> = accessor.getArray();
  if (array === null) return null;
  if (accessor.getNormalized() === false) return Array.from(array);
  const width: number = accessor.getElementSize();
  const count: number = accessor.getCount();
  const values: number[] = new Array<number>(count * width);
  const element: number[] = new Array<number>(width);
  for (let index: number = 0; index < count; ++index) {
    accessor.getElement(index, element);
    for (let component: number = 0; component < width; ++component)
      values[index * width + component] = element[component]!;
  }
  return values;
}
