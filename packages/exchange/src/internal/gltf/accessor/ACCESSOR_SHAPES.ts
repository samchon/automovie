import type { IAccessorShape } from "./IAccessorShape";

/** Rows and columns of each glTF accessor `type`. */
export const ACCESSOR_SHAPES: ReadonlyMap<string, IAccessorShape> = new Map<
  string,
  IAccessorShape
>([
  ["SCALAR", { rows: 1, columns: 1 }],
  ["VEC2", { rows: 2, columns: 1 }],
  ["VEC3", { rows: 3, columns: 1 }],
  ["VEC4", { rows: 4, columns: 1 }],
  ["MAT2", { rows: 2, columns: 2 }],
  ["MAT3", { rows: 3, columns: 3 }],
  ["MAT4", { rows: 4, columns: 4 }],
]);
