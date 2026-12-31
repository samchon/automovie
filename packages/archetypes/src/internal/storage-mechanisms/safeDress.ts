import { scaled } from "../authored-measures/scaled";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { pocket } from "../detail-forms/pocket";
import { slab } from "../detail-forms/slab";

/**
 * What each part of a safe shows in high detail: a thick door with broken edges, a groove
 * round its field and two outside hinges, a lever on its rose and a ribbed dial.
 *
 * @param hinge The side of the door's hinge along X.
 */
export function safeDress(hinge: 1 | -1): readonly IDetailForm.Row[] {
  // Seat a flush panel in one recess. Four adjoining cuts would each
  // leave a wall at their shared corners.
  const opening: ICellDress.Span = [[-0.5, 1], [0.5, -1]];
  const panel: ICellDress.Span = [[-0.5, 1.12], [0.5, -1.12]];
  const face = bodies(
    slab("z", [[-0.5, 0], [0.42, 0], [0.5, 0.06]], [
      pocket(0.45, 0.5, opening, opening),
    ]),
    block([panel, panel, [0.45, 0.5]]),
  );
  const hinges = bodies(...[-0.36, 0.3].map((at): ICellDress.IBody => ({
    stud: [[0.16, 0], [0.18, 0.02], [0.18, 0.98], [0.16, 1]],
    toward: "y",
    // The pin turns on the front edge shared with the frame, as in declareSafe.
    at: [scaled<never>(0.5, hinge), at, 0.5],
  })));
  return [
    [/^door$/, {
      ...hinges,
      bodies: [
        // Limit the groove ruler to 40% of either side even on a very
        // thick door. The plate and its field still span the full cell.
        {
          size: { x: 0.4, y: 0.4 },
          form: { ...face, bodies: face.bodies.map(({ form }) => ({ form, size: { x: 2.5, y: 2.5 } })) },
        },
        // The upper hinge starts four fifths of the way up. Keep both
        // barrels equally long and leave their radius and axis unchanged.
        ...hinges.bodies.map((body): IDetailForm.Dress["bodies"][number] => ({
          ...body,
          size: { ...body.size, y: 0.2 },
          form: {
            type: "finish",
            unit: "shortest",
            bodies: [{ form: body.form, size: { y: [0, 1] } }],
          },
        })),
      ],
    }],
    [/^spindle$/, JOINERY_DRESSES.rose],
    [/^lever$/, ROUND_DRESSES.bar],
    [/^dial$/, flutedKnob(30, 0.94)],
    [/^(side-(left|right)|back|bottom|roof|stile-(left|right)|rail-(top|bottom)|shelf)$/, JOINERY_DRESSES.board],
  ];
}
