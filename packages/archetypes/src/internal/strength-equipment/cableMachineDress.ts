import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { weightStackDress } from "./weightStackDress";

/** A cable machine: a stack to each column, a grooved pulley, what hangs from it and a seat. */
export function cableMachineDress(
  { stackMass, selected, hands }: Pick<AutoMovieArchetypeCableMachine.IParams, "stackMass" | "selected" | "hands">,
): readonly IDetailForm.Row[] {
  return [
    ...weightStackDress(stackMass, selected),
    [/^seat$/, APPARATUS_DRESSES.cushionY],
    [/^knee-roller$/, APPARATUS_DRESSES.foam],
    [/^plate-(left|right)$/, APPARATUS_DRESSES.treadFront],
    [/^pulley(-left|-right)?$/, APPARATUS_DRESSES.pulley],
    [/^handle/, hands === undefined ? APPARATUS_DRESSES.grip : APPARATUS_DRESSES.twoGrips],
    [/^(foot-|crossbeam)/, APPARATUS_DRESSES.tubeX],
    [/^(post-|seat-post|carriage)/, APPARATUS_DRESSES.tubeY],
    [/^(base|top|seat-rail)/, APPARATUS_DRESSES.tubeZ],
    [/^(rod-|pulley-arm|knee-post)/, ROUND_DRESSES.bar],
  ];
}
