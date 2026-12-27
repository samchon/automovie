import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bodies } from "../detail-forms/bodies";
import { evenSpans } from "../detail-forms/evenSpans";
import { outline } from "../detail-forms/outline";

/**
 * Stuffed cushions side by side along X, one for each place, that meet at their fullest and
 * draw in to a sewn edge on both faces.
 *
 * @param axis The axis through their thickness.
 */
export function seatCushions(
  axis: "y" | "z",
  places: number,
): IDetailForm.Dress {
  return bodies(...evenSpans(places, 1).map(([from, to]): ICellDress.IBody => ({
    axis,
    sections: ([[-0.5, 0.2], [-0.3, 0.05], [0, 0], [0.3, 0.05], [0.5, 0.2]] as const).map((
      [station, inset],
    ) => ({
      station,
      outline: outline([[from, inset], [to, -inset]], [[-0.5, inset], [0.5, -inset]], 0.3),
    })),
  })));
}
