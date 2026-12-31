import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, distance, length, subtract } from "../vectors/vector3";
import type { ISheetNet } from "./ISheetNet";

/** Measure how far a corner of a triangle stands from the side across from it, metres. */
export function measureCellHeight(
  { points, cells }: Pick<ISheetNet, "points" | "cells">,
  cell: number,
  corner: number,
): number {
  const [from, to]: readonly IAutoMovieVector3[] = cells[cell]!.corners
    .filter((point: number): boolean => point !== corner)
    .map((point: number): IAutoMovieVector3 => points[point]!);
  const place: IAutoMovieVector3 = points[corner]!;
  return (
    length(cross(subtract(from!, place), subtract(to!, place))) /
    distance(from!, to!)
  );
}
