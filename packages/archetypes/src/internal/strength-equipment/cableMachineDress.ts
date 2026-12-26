import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { APPARATUS_DRESSES as A } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { weightStackDress } from "./weightStackDress";

/** A cable machine: a stack to each column, a grooved pulley, what hangs from it and a seat. */
export function cableMachineDress(
  { stackMass, selected, hands }: Pick<AutoMovieArchetypeCableMachine.IParams, "stackMass" | "selected" | "hands">,
): readonly IDetailForm.Row[] {
  return [
    ...weightStackDress(stackMass, selected),
    [/^seat$/, A.cushionY],
    [/^knee-roller$/, A.foam],
    [/^plate-(left|right)$/, A.treadFront],
    [/^pulley(-left|-right)?$/, A.pulley],
    [/^handle/, hands === undefined ? A.grip : A.twoGrips],
    [/^(base|top|crossbeam)/, A.tubeX],
    [/^(post-|seat-post|carriage)/, A.tubeY],
    [/^(foot-|seat-rail)/, A.tubeZ],
    [/^(rod-|pulley-arm|knee-post)/, ROUND_DRESSES.bar],
  ];
}
