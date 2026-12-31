import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";

/**
 * The form of a bar whose level section changes with its height, in the axes of its box.
 *
 * @param stations The sections from low to high, metres. Each has its size along `X` and `Z`
 *   and, where it leaves the axis, its middle there.
 */
export function taperedDrawing(
  stations: readonly {
    readonly y: IObjectPart.Measure;
    readonly width: IObjectPart.Measure;
    readonly depth: IObjectPart.Measure;
    readonly x?: IObjectPart.Measure;
    readonly z?: IObjectPart.Measure;
    /** How the sides run to the next station. */
    readonly curve?: AutoMovieArchetypeSketch.ISection<string>["curve"];
  }[],
): IObjectPart.IPiece["drawing"] {
  return AutoMovieArchetypeSketch.loft<string>(
    stations.map(({ y, width, depth, x = 0, z = 0, curve }) => {
      const corner = (
        right: 1 | -1,
        front: 1 | -1,
      ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
        point: [
          sum<string>(x, scaled<string>(scaled<string>(0.5, right), width)),
          sum<string>(z, scaled<string>(scaled<string>(0.5, front), depth)),
        ],
        corner: true,
      });
      return AutoMovieArchetypeSketch.section<string>(y, [
        corner(1, -1),
        corner(1, 1),
        corner(-1, 1),
        corner(-1, -1),
      ], curve);
    }),
  );
}
