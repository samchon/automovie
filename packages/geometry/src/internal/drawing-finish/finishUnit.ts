import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Metres of one unit in a cell. */
export function finishUnit(
  unit: IAutoMovieModelDrawingFinish.Unit | undefined,
  half: IAutoMovieVector3,
  shape: IAutoMovieModelShape | undefined,
): number {
  switch (unit) {
    case undefined:
      return 1;
    case "shortest":
      return Math.min(half.x, half.y, half.z);
    case "wall":
      if (shape?.type === "tube")
        return Math.min(...shape.stations.map(({ outer, inner = 0 }) => outer - inner)) / 2;
      if (shape?.type === "extrusion" && shape.wall) return shape.wall.thickness / 2;
      throw new RangeError("Only a whole tube or an extrusion with a wall has the unit \"wall\".");
    case "x":
    case "y":
    case "z":
      return half[unit];
  }
}
