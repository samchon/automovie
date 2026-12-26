import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import type { IFinishCell } from "./IFinishCell";

/** The tube whose axis runs through the middle of a cell, if the part is one. */
export function tubeRound({ shape, middle }: IFinishCell): IAutoMovieModelShapeTube | undefined {
  return shape?.type === "tube" && middle.x === 0 && middle.z === 0 ? shape : undefined;
}
