import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { framed } from "../detail-forms/framed";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The latch spindle and the raised rim around the cylinder, from the leaf outwards. */
const SPINDLE = turnedForm([
  [1, 0],
  [1, 0.1],
  [0.94, 0.15],
  [0.78, 0.17],
  [0.73, 0.25],
  [0.73, 0.79],
  [0.81, 0.86],
  [0.85, 0.88],
  [0.85, 1],
]);
const ROSE = turnedForm([
  [1, 0],
  [1, 0.76],
  [0.97, 0.9],
  [0.9, 1],
  [0.77, 1],
  [0.72, 0.89],
  [0.7, 1],
]);

/** A pair of raised panels between the stiles, and the metalwork of either face. */
export const DOOR_DRESSES: readonly IDetailForm.Row[] = [
  [/^leaf$/, framed("z", 0.11, true, [1, 2])],
  // Work only the outer arris of the strike jamb. Its bolt holes keep their cut.
  [/^jamb-/, workedEdge("z", [[0, 0.05], [0.05, 0], [0.95, 0], [1, 0.05]])],
  [/^(head|jamb-.*|push-plate)$/, JOINERY_DRESSES.board],
  [/^(pull|push)-stem$/, SPINDLE],
  [/^(pull|push)-bar$/, JOINERY_DRESSES.pull],
  [/^deadbolt-(rose|cylinder)$/, ROSE],
  [/^deadbolt-bolt$/, ROUND_DRESSES.bar],
  [/^deadbolt-thumbturn$/, roundedBox(0.2)],
  [/^latch-bolt$/, roundedBox(0.1)],
];
