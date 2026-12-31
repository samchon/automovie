import type { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { SEATED_DRESS } from "./SEATED_DRESS";
import { weightStackDress } from "./weightStackDress";

/** A machine with a lever: its pads, stack, rollers, grips and frame. */
export function leverMachineDress(
  { stack }: Pick<AutoMovieArchetypeLeverMachine.IParams, "stack">,
): readonly IDetailForm.Row[] {
  return [
    ...SEATED_DRESS,
    ...weightStackDress(stack.mass, stack.selected),
    [/^(roller|lap-roller)$/, APPARATUS_DRESSES.foam],
    [/^handle-/, APPARATUS_DRESSES.grip],
    [/^(rod-|axle-|lap-post-)/, ROUND_DRESSES.bar],
    [
      /^(skid|pillar|upright|cross|top|arm|seat-post|back-post|spine|hold-bar)/,
      APPARATUS_DRESSES.tubeY,
    ],
  ];
}
