import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bodies } from "../detail-forms/bodies";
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
  const pitch = { operator: "/", left: 1, right: places } as const;
  const right = difference<never>(pitch, 0.5);
  const cushion = bodies({
    axis,
    sections: ([[-0.5, 0.2], [-0.3, 0.05], [0, 0], [0.3, 0.05], [0.5, 0.2]] as const).map(
      ([station, inset]) => {
        const opposite = scaled<never>(-1, inset);
        return {
          station,
          outline: outline(
            [[-0.5, inset], [right, opposite]],
            [[-0.5, inset], [0.5, opposite]],
            0.3,
          ),
        };
      },
    ),
  });
  return {
    ...cushion,
    bodies: cushion.bodies.map((body) => ({
      ...body,
      repeat: { type: "row", count: places, step: { x: scaled<never>(2, pitch) } },
    })),
  };
}
