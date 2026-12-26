import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { cellHeight } from "./cellHeight";

/**
 * A ring open round local Y from the closed section of its wall.
 *
 * @param section Shares of the wall from its bore, 0, to its outside, 1, and of the height,
 *   up the outside and down the bore, with a further rise in shares of the wall. The last
 *   point joins the first.
 * @param bore The bore's share of the radius, for a cell that states none.
 */
export function ringForm(section: IDetailForm.Meridian, bore: number = 0): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>) => {
    const outer = scaled(0.5, cell.size.x);
    const inner = cell.bore ?? scaled(bore, outer);
    const wall = difference(outer, inner);
    const points = section.map(([share, height, rise = 0]) => ({
      x: sum(inner, scaled(share, wall)),
      y: sum(cellHeight(cell, height), scaled(rise, wall)),
    }));
    return Sketch.revolve<D>([...points, points[0]!]);
  };
}
