import type { ICenterPath } from "./ICenterPath";
import type { IHermiteCell } from "./IHermiteCell";

export interface IHermiteCenterPath extends ICenterPath {
  readonly type: "polynomial-translation";
  readonly cells: readonly IHermiteCell[];
}
