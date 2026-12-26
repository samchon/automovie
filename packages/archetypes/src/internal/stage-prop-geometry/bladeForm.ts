import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { straightSpine } from "../detail-forms/straightSpine";
import { bladeSection } from "./bladeSection";

/**
 * A ground head along local Y with four edges and hollow faces.
 *
 * @param hollow The middle of a face as {@link bladeSection} takes it.
 * @param stations Shares of the length from the lower end, of the thickness along X and of the
 *   width along Z.
 */
export function bladeForm(
  hollow: number,
  stations: readonly (readonly [at: number, thick: number, wide: number])[],
): IDetailForm.Dress {
  return <D extends string>(cell: IDetailForm.ICell<D>) => Sketch.sweep<D>({
    spine: straightSpine(cell, "y").spine,
    walls: "smooth",
    stations: stations.map(([at, thick, wide]) => ({
      at,
      section: bladeSection(scaled(thick, cell.size.x), scaled(wide, cell.size.z), hollow),
    })),
  });
}
