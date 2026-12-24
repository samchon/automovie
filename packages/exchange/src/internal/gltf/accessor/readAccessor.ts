import { ImportFault } from "../../fault/ImportFault";
import { object } from "../properties/object";
import { ACCESSOR_COMPONENTS } from "./ACCESSOR_COMPONENTS";
import { ACCESSOR_SHAPES } from "./ACCESSOR_SHAPES";
import type { IAccessorComponent } from "./IAccessorComponent";
import type { IAccessorShape } from "./IAccessorShape";
import type { IAccessorSource } from "./IAccessorSource";
import { accessorColumnByteLength } from "./accessorColumnByteLength";
import { accessorElementByteLength } from "./accessorElementByteLength";

/**
 * Decodes one admitted accessor to numbers, element after element.
 *
 * An accessor without a buffer view starts as zeros, and sparse storage then
 * replaces the elements it names. A normalized integer becomes a fraction of its
 * type's maximum, and the lowest signed value becomes -1. The ranges and the
 * count must be admitted already. Sparse indices are checked here, because they
 * lie in the payload.
 *
 * @reference Khronos glTF 2.0 specification, sections 3.6.2.2 "Accessor Data
 *   Types", 3.6.2.3 "Sparse Accessors" and 3.6.2.4 "Data Alignment".
 */
export function readAccessor(
  source: IAccessorSource,
  accessorIndex: number,
): Float64Array {
  const accessor: Record<string, unknown> = object(
    source.accessors[accessorIndex],
    `accessors[${accessorIndex}]`,
  );
  const type: number = accessor.componentType as number;
  const component: IAccessorComponent = ACCESSOR_COMPONENTS.get(type)!;
  const { rows, columns }: IAccessorShape = ACCESSOR_SHAPES.get(
    accessor.type as string,
  )!;
  const columnBytes: number = accessorColumnByteLength(
    component.bytes,
    rows,
    columns,
  );
  const elementBytes: number = accessorElementByteLength(
    type,
    accessor.type as string,
  );
  const maximum: number | null =
    accessor.normalized === true ? component.maximum : null;
  const width: number = rows * columns;
  const count: number = accessor.count as number;
  const values: Float64Array = new Float64Array(count * width);

  function decode(view: DataView, from: number, element: number): void {
    let to: number = element * width;
    for (let column: number = 0; column < columns; ++column)
      for (let row: number = 0; row < rows; ++row) {
        const stored: number = component.read(
          view,
          from + column * columnBytes + row * component.bytes,
        );
        values[to++] =
          maximum === null ? stored : Math.max(stored / maximum, -1);
      }
  }

  if (accessor.bufferView !== undefined) {
    const { view, stride }: IStoredView = openView(
      source,
      accessor.bufferView as number,
      (accessor.byteOffset as number | undefined) ?? 0,
    );
    for (let element: number = 0; element < count; ++element)
      decode(view, element * (stride ?? elementBytes), element);
  }
  if (accessor.sparse !== undefined) {
    const sparse: Record<string, unknown> = object(
      accessor.sparse,
      `accessors[${accessorIndex}].sparse`,
    );
    const indices: Record<string, unknown> = object(
      sparse.indices,
      `accessors[${accessorIndex}].sparse.indices`,
    );
    const replaced: Record<string, unknown> = object(
      sparse.values,
      `accessors[${accessorIndex}].sparse.values`,
    );
    const index: IAccessorComponent = ACCESSOR_COMPONENTS.get(
      indices.componentType as number,
    )!;
    const places: DataView = openView(
      source,
      indices.bufferView as number,
      (indices.byteOffset as number | undefined) ?? 0,
    ).view;
    const stored: DataView = openView(
      source,
      replaced.bufferView as number,
      (replaced.byteOffset as number | undefined) ?? 0,
    ).view;
    let previous: number = -1;
    for (let entry: number = 0; entry < (sparse.count as number); ++entry) {
      const element: number = index.read(places, entry * index.bytes);
      if (element <= previous || element >= count)
        throw new ImportFault(
          `accessors[${accessorIndex}].sparse.indices`,
          `They must rise below ${count}, but entry ${entry} is ${element}.`,
        );
      previous = element;
      decode(stored, entry * elementBytes, element);
    }
  }
  return values;
}

/** Resident bytes from an accessor's first element on. */
interface IStoredView {
  view: DataView;

  /** Declared distance between elements, or `undefined` for packed ones. */
  stride: number | undefined;
}

function openView(
  source: IAccessorSource,
  viewIndex: number,
  offset: number,
): IStoredView {
  const bufferView: Record<string, unknown> = object(
    source.bufferViews[viewIndex],
    `bufferViews[${viewIndex}]`,
  );
  const bytes: Uint8Array = source.payloads[bufferView.buffer as number]!;
  const start: number =
    ((bufferView.byteOffset as number | undefined) ?? 0) + offset;
  return {
    view: new DataView(
      bytes.buffer,
      bytes.byteOffset + start,
      bytes.byteLength - start,
    ),
    stride: bufferView.byteStride as number | undefined,
  };
}
