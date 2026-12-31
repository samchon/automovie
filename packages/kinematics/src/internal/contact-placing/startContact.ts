import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSource } from "./IContactSource";
import type { IContactSpan } from "./IContactSpan";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import type { findContactSides } from "./findContactSides";
import { standAtStart } from "./standAtStart";

/**
 * What a relation keeps that holds from the first second of its body and whose frames meet in the
 * state in which that body begins, or `null` for any other one.
 *
 * @param found The sides of the relation, as `findContactSides` gives them.
 * @param directions Its directions, as `listDirections` gives them.
 */
export function startContact(
  props: IContactSource,
  { statement, from }: IContactSpan,
  found: ReturnType<typeof findContactSides>,
  directions: readonly RelationDirection[],
): AutoMovieKinematicsContactPlacing.IPlace | null {
  const { staging, schedule } = props;
  if (
    !found.success ||
    schedule.seconds[staging.bodies[found.value.tip.body]!.from] !== from
  )
    return null;
  const relation = staging.statements[statement]!.statement as RelationStatement;
  if (directions.some((one) => one.type === "rested" && one.at !== undefined))
    return null;
  const stood = standAtStart(
    props,
    found.value,
    directions,
    relation.meet === "surfaces",
    from,
    { ...staging.staging.tolerance, ...relation.tolerance },
  );
  if (!stood.success || !stood.value) return null;
  return {
    statement,
    values: Float64Array.from(
      stood.value,
      (value, index) => (directions[index]!.type === "rested"
        ? value
        : Number.NaN),
    ),
    at: from,
    moved: 0,
    by: null,
  };
}
