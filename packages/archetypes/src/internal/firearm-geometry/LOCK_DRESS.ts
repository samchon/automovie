import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { bodies } from "../detail-forms/bodies";
import { plateForm } from "../detail-forms/plateForm";
import { pocket } from "../detail-forms/pocket";
import { roundedBox } from "../detail-forms/roundedBox";
import { slab } from "../detail-forms/slab";
import { turnedForm } from "../detail-forms/turnedForm";
import { GUN_DRESSES } from "./GUN_DRESSES";

/** The parts of a flintlock, a matchlock and a percussion lock. Design choices. */
export const LOCK_DRESS: readonly IDetailForm.Row[] = [
  [/^lock-plate$/, plateForm("x", [
    [-0.4, -1], [-0.9, -0.5], [-1, 0], [-0.9, 0.6], [-0.3, 1], [0.4, 1], [1, 0.6], [1, -0.2], [0.6, -0.7], [0.2, -1],
  ])],
  // A block hollowed from above to hold the priming.
  [/^pan$/, bodies(slab("y", [[-0.5, 0.15, 0.2], [-0.2, 0, 0.2], [0.5, 0, 0.2]], [
    pocket(-0.2, 0.5, [-0.38, 0.38], [-0.38, 0.38], 0.2),
  ]))],
  [/^frizzen$/, plateForm("z", [[-1, -1], [1, -1], [1, 0.75], [0.7, 1], [-0.7, 1], [-1, 0.75]], [], { inset: 0.04, run: 0.2 })],
  // Two jaws that hold the flint, over a bent neck.
  [/^cock$/, turnedForm([
    [0, 0], [0.9, 0], [1, 0.04], [0.75, 0.2], [0.6, 0.5], [0.6, 0.7], [1, 0.74], [1, 0.84], [0.5, 0.86], [0.5, 0.91],
    [1, 0.93], [0.9, 1], [0, 1],
  ])],
  // An arm in the form of an S.
  [/^serpentine$/, plateForm("x", [
    [-1, -0.9], [-0.5, -0.2], [0.1, -1], [0.6, -0.9], [1, -0.2], [1, 1], [0.7, 0.5], [0.1, 0], [-0.4, 1], [-0.8, 0.9], [-1, 0.4],
  ], [], { inset: 0.03, run: 0.15 })],
  // A threaded foot under the cone that the cap sits on.
  [/^nipple$/, turnedForm([[0, 0], [1, 0], [1, 0.35], [0.8, 0.4], [0.6, 1], [0, 1]])],
  [/^hammer$/, GUN_DRESSES.hammer],
  [/^hammer-nose$/, ROUND_DRESSES.bar],
  // The end that the thumb takes.
  [/^hammer-spur$/, turnedForm([[0, 0], [0.7, 0], [0.6, 0.45], [1, 0.8], [1, 1, -0.4], [0.6, 1], [0, 1]])],
  // A wider button at the end that is taken.
  [/^ramrod$/, turnedForm([[0, 0], [0.7, 0], [0.7, 1, -5], [1, 1, -4], [1, 1, -0.4], [0.7, 1], [0, 1]])],
  [/^pipe(-\d+)?$/, ROUND_DRESSES.easedRing],
  [/^stud$/, roundedBox(0.2)],
  [/^trigger$/, GUN_DRESSES.trigger],
];
