import { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { contactNeighbours } from "../contact-placing/contactNeighbours";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMovementSource } from "./IMovementSource";

/** Resolve each connected set of rests once and replay its findings on dependent reads. */
export function prepareRestingValues(
  props: Pick<IMovementSource, "staging" | "schedule" | "pieces">,
): NonNullable<IMovementSource["resting"]> {
  const neighbours = contactNeighbours(props);
  const groups = new Map<number, readonly StagedFinding[]>();
  const values = new Map<number, Float64Array>();
  return (statement, findings) => {
    let group = groups.get(statement);
    if (!group) {
      const relations = neighbours(new Set([statement]));
      const placed = AutoMovieKinematicsContactPlacing.place({ ...props, relations });
      const told: StagedFinding[] = [];
      for (const one of takeStaged(placed, told))
        if (!values.has(one.statement)) values.set(one.statement, one.values);
      for (const relation of relations) groups.set(relation, told);
      group = told;
    }
    if (group.length && !findings.includes(group[0]!)) findings.push(...group);
    return values.get(statement);
  };
}
