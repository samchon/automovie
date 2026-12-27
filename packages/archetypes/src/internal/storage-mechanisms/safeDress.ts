import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES as ROUND } from "../detail-forms/ROUND_DRESSES";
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
  const groove = (at: number, side: 1 | -1): ICellDress.Span =>
    [
      [at, side],
      [at, side * 1.12],
    ];
  const across: readonly ICellDress.Span[] = [groove(-0.5, 1), groove(0.5, -1)];
  const whole: ICellDress.Span = [
    [-0.5, 1],
    [0.5, -1],
  ];
  return [
    [/^door$/, bodies(
      slab("z", [[-0.5, 0], [0.42, 0], [0.5, 0.06]], [
        ...across.map((x) => pocket(0.45, 0.5, x, whole)),
        ...across.map((y) => pocket(0.45, 0.5, [[-0.5, 1.12], [0.5, -1.12]], y)),
      ]),
      ...[-0.36, 0.3].map((at): ICellDress.IBody => ({
        stud: [[0.16, 0], [0.18, 0.02], [0.18, 0.98], [0.16, 1]],
        toward: "y",
        at: [[0.5 * hinge, -0.2 * hinge], at, 0.5],
      })),
    )],
    [/^spindle$/, JOINERY.rose],
    [/^lever$/, ROUND.bar],
    [/^dial$/, flutedKnob(30, 0.94)],
    [/^(side-(left|right)|back|bottom|roof|stile-(left|right)|rail-(top|bottom)|shelf)$/, JOINERY.board],
  ];
}
