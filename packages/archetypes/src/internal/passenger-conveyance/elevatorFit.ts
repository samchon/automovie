import type { IAutoMovieModelConstraint, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";

/** Each leaf covers a positive share of the clear width. The closed row fills it once. */
export function elevatorFit(
  wall: number,
  aside: number,
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined,
): readonly IAutoMovieModelConstraint<AutoMovieArchetypeElevator.Dimension>[] {
  const rows: IAutoMovieModelConstraint<AutoMovieArchetypeElevator.Dimension>[] = [
    {
      terms: { height: 1, doorHeight: -1 },
      minimum: 0,
      open: "minimum",
      reason: "A header closes the car over the door.",
    },
    {
      terms: { width: 0.5, door: -0.5 },
      minimum: aside,
      open: "minimum",
      reason: "A front return stands on the left of the door.",
    },
    {
      terms: { width: -0.5, door: 0.5 },
      maximum: aside,
      open: "maximum",
      reason: "A front return stands on the right of the door.",
    },
    {
      terms: { depth: 1, returnDepth: -1 },
      minimum: wall,
      reason: "The leaves slide in front of the front returns.",
    },
  ];
  if (leaves !== undefined) {
    let covered: IAutoMovieModelDeclaration.IExpression<never> = 0;
    for (const [index, leaf] of leaves.entries()) {
      rows.push({
        terms: { door: leaf.width },
        minimum: 0,
        open: "minimum",
        reason: `Door leaf ${index} has a positive width.`,
      });
      covered = sum<never>(covered, leaf.width);
    }
    rows.push({
      terms: { door: difference<never>(covered, 1) },
      minimum: 0,
      maximum: 0,
      reason: "The closed leaves must cover exactly one doorway.",
    });
  }
  return rows;
}
