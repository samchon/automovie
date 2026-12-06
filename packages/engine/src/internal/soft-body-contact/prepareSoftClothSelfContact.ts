import type { IAutoMovieProjectSoftClothSelfContact as Cloth } from "@automovie/interface";

import { SOFT_MAX_PARTICLES } from "../soft-body-limits/SOFT_MAX_PARTICLES";
import { prepareIndexedClothSelfContact } from "./prepareIndexedClothSelfContact";

/** Prepare cloth self-contact on the indexed features of a rectangular grid. */
export function prepareSoftClothSelfContact(
  props: Pick<Cloth.IProps, "columns" | "rows" | "thickness" | "friction">,
): ReturnType<typeof prepareIndexedClothSelfContact> {
  if (
    !Number.isInteger(props.columns) ||
    !Number.isInteger(props.rows) ||
    props.columns < 2 ||
    props.rows < 2 ||
    props.columns * props.rows > SOFT_MAX_PARTICLES
  )
    throw new RangeError(
      `Cloth self-contact needs at least two rows and columns and at most ${SOFT_MAX_PARTICLES} particles.`,
    );
  if (props.thickness <= 0 || props.friction < 0)
    throw new RangeError(
      "Cloth self-contact needs a positive half thickness and nonnegative friction.",
    );
  const {
    columns,
    rows,
    thickness,
    friction,
  }: Pick<Cloth.IProps, "columns" | "rows" | "thickness" | "friction"> = props;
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
