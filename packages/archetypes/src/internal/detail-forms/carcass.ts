import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";
import { block } from "./block";
import { bodies } from "./bodies";
import { evenSpans } from "./evenSpans";
import { pocket } from "./pocket";

const FULL = [-0.5, 0.5] as const;

/**
 * A closed cabinet on the floor: a base that stands back under it, and panels on its front and
 * its rear across Z. A design choice.
 *
 * @param columns How many panels stand side by side.
 * @param low The place of the cabinet's underside over the base.
 */
export function carcass(
  columns: number,
  low: number = -0.38,
): IDetailForm.Dress {
  const spans = evenSpans(columns, 0.82);
  return bodies(
    block([[[-0.5, 0.05], [0.5, -0.05]], [-0.5, low], [[-0.5, 0.05], [0.5, -0.1]]], "y"),
    {
      ...block([FULL, [difference<never>(low, 0.06), 0.5], FULL], "z"),
      openings: spans.flatMap((x) => [
        pocket([0.5, -0.03], 0.5, x, [sum<never>(low, 0.02), 0.45]),
        pocket(-0.5, [-0.5, 0.03], x, [sum<never>(low, 0.02), 0.45]),
      ]),
    },
    ...evenSpans(columns, 0.66).map((x): ICellDress.IBody =>
      block([x, [sum<never>(low, 0.09), 0.38], [[-0.5, 0.012], [0.5, -0.012]]], "z")),
  );
}
