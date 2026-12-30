import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * A form about an axis with equal ribs or flutes round it, such as the grip of a knob. The
 * bore of a tube stays open in it about local Y.
 *
 * @param pitch One rib and the way to the next: turns in shares of the pitch, and how far
 *   each point stands from the body, 0, to the rib, 1.
 * @param stations Shares of the length, and of the radius for the body and for the ribs.
 */
export function ribbedForm(
  count: number,
  pitch: readonly (readonly [turn: number, rib: number])[],
  stations: readonly (readonly [
    at: IDetailForm.Length<never>,
    body: IDetailForm.Length<never>,
    rib: IDetailForm.Length<never>,
  ])[],
  axis: IDetailForm.Axis = "y",
): IDetailForm.Dress {
  return {
    type: "finish",
    bodies: [
      {
        form: {
          type: "drawn",
          axis,
          ...(axis === "y" && { bored: true }),
          stations: stations.map(([at, body, raised]) => ({
            at,
            section: {
              type: "ribs",
              count,
              pitch: pitch.map(
                ([turn, rib]) => [
                  turn,
                  sum<never>(body, scaled<never>(rib, difference<never>(raised, body))),
                ] as const,
              ),
            },
          })),
        },
      },
    ],
  };
}
