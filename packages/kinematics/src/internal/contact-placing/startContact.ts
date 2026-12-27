import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSpan } from "./IContactSpan";
import type { RelationStatement } from "./RelationStatement";
import { findContactSides } from "./findContactSides";
import { listDirections } from "./listDirections";
import { standAtStart } from "./standAtStart";

/**
 * What a relation keeps that holds from the first second of its body and whose frames meet in the
 * state in which that body begins, or `null` for any other one.
 */
export function startContact(
  props: AutoMovieKinematicsContactPlacing.IProps,
  { statement, from }: IContactSpan,
): AutoMovieKinematicsContactPlacing.IPlace | null {
  const { staging, schedule } = props;
  const found = findContactSides(staging, statement);
  if (
    !found.success ||
    schedule.seconds[staging.bodies[found.value.tip.body]!.from] !== from
  )
    return null;
  const relation = staging.statements[statement]!.statement as RelationStatement;
  const directions = listDirections(relation);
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
