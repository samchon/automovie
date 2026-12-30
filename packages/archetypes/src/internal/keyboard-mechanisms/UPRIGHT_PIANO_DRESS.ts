import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { slabForm } from "../detail-forms/slabForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** A lid runs straight along the keyboard. */
const WHOLE = [
  [0, 1],
  [1, 1],
] as const;

/** What high detail shows of an upright piano's case, keys and pedals. The mouldings are design choices. */
export const UPRIGHT_PIANO_DRESS: readonly IDetailForm.Row[] = [
  // The hinge's edge stays square and the free one is rounded.
  [/^top-lid$/, slabForm("x", [
    [-1, -1], [1, -1], [1, 0.97], [0.7, 0.992], [0, 1], [-0.7, 0.992], [-1, 0.97],
  ], WHOLE)],
  [/^fallboard$/, slabForm("x", [
    [-1, -1], [0.94, -1], [0.98, -0.7], [1, 0], [0.98, 0.7], [0.94, 1], [-1, 1],
  ], WHOLE)],
  [/^upper-panel$/, JOINERY_DRESSES.leaf],
  [/^side-/, JOINERY_DRESSES.board],
  [/^(cheek|key-block)-/, roundedBox(0.08)],
  // The lower face of a white key is the front of its outline.
  [/^whiteKey/, workedEdge("z", [[0, 0.06], [0.06, 0], [1, 0]])],
  // An ebony leans in on all sides and is round along its top.
  [/^blackKey\{key\}$/, edgedForm("y", "x", 0.15, [[0, 0], [0.5, 0], [0.88, 0.09], [0.96, 0.13], [1, 0.22]])],
  [/-pedal-neck$/, roundedBox(0.2)],
  // A cast tongue that widens to a round front.
  [/-pedal-plate$/, slabForm("y", [
    [-1, -0.8], [0.5, -1], [0.8, -0.93], [0.95, -0.6], [1, 0], [0.95, 0.6], [0.8, 0.93], [0.5, 1], [-1, 0.8],
  ], [[0, 0.94], [0.25, 1], [0.75, 1], [1, 0.95]])],
];
