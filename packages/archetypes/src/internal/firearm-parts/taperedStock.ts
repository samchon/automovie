import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import type { IStockSection } from "./IStockSection";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A stock that runs straight from one upright section to another one farther to `+Z`.
 *
 * The solid is a bar of the mean section, and high detail draws both ends.
 *
 * @param more Its matter, and what carries it.
 */
export function taperedStock(
  rear: IStockSection,
  front: IStockSection,
  more: Pick<IObjectPart.IPiece, "matter" | "on">,
): IObjectPart.IPiece {
  const mean = (key: keyof IStockSection): Measure => times(0.5, plus(rear[key], front[key]));
  const length: Measure = less(front.z, rear.z);
  const middle: Measure = mean("y");
  const drawn = ({ y, width, height, cut }: IStockSection, share: number): AutoMovieArchetypeSketch.ISection => {
    const x: Measure = times(0.5, width);
    const z: Measure = times(0.5, height);
    // The bar's own +Z points down.
    const drop: Measure = less(middle, y);
    const corner = (
      side: 1 | -1,
      down: 1 | -1,
      wide: Measure,
      high: Measure,
    ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
      point: [times(side, wide), plus(drop, times(down, high))],
      corner: true,
    });
    return AutoMovieArchetypeSketch.section<string>(times(share, length), [
      corner(1, -1, x, less(z, cut)),
      corner(1, 1, x, less(z, cut)),
      corner(1, 1, less(x, cut), z),
      corner(-1, 1, less(x, cut), z),
      corner(-1, 1, x, less(z, cut)),
      corner(-1, -1, x, less(z, cut)),
      corner(-1, -1, less(x, cut), z),
      corner(1, -1, less(x, cut), z),
    ]);
  };
  return {
    ...boxPiece([mean("width"), length, mean("height")], {
      ...more,
      at: [0, middle, mean("z")],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    }),
    drawing: AutoMovieArchetypeSketch.loft<string>([drawn(rear, -0.5), drawn(front, 0.5)]),
  };
}
