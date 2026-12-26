import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { cellHeight } from "./cellHeight";

/** A solid turned about local Y. */
export function turnedForm(meridian: IDetailForm.Meridian): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>) =>
    Sketch.revolve<D>(meridian.map(([radius, height, rise = 0]) => ({
      x: scaled(0.5 * radius, cell.size.x),
      y: sum(cellHeight(cell, height), scaled(0.5 * rise, cell.size.x)),
    })));
}
