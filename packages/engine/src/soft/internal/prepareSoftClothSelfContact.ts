import type { IAutoMovieProjectSoftClothSelfContact as Cloth } from "@automovie/interface";

import { prepareIndexedClothSelfContact } from "./prepareIndexedClothSelfContact";

/** Prepare cloth self-contact on the indexed features of a rectangular grid. */
export function prepareSoftClothSelfContact({
  columns,
  rows,
  thickness,
  friction,
}: Pick<Cloth.IProps, "columns" | "rows" | "thickness" | "friction">): ReturnType<
  typeof prepareIndexedClothSelfContact
> {
  const triangles: [number, number, number][] = [];
  const edges: [number, number][] = [];
  for (let row: number = 0; row < rows; ++row)
    for (let column: number = 0; column < columns; ++column) {
      const a: number = row * columns + column;
      const b: number = a + columns;
      if (column + 1 < columns) edges.push([a, a + 1]);
      if (row + 1 < rows) edges.push([a, b]);
      if (row + 1 < rows && column + 1 < columns) {
        edges.push([a + 1, b]);
        triangles.push([a, b, a + 1], [a + 1, b, b + 1]);
      }
    }
  return prepareIndexedClothSelfContact({
    count: columns * rows,
    triangles,
    edges,
    thickness,
    friction,
  });
}
