import type { IFinishCell } from "./IFinishCell";
import type { IRoundWall } from "./IRoundWall";
import { roundWall } from "./roundWall";

/** The wall round the middle of a cell, if the part has one and its axis runs there. */
export function cellWall(
  { shape, middle }: IFinishCell,
): IRoundWall | undefined {
  return shape && middle.x === 0 && middle.z === 0
    ? roundWall(shape)
    : undefined;
}
