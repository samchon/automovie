import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";

/** The six directions of a relation: x, y and z, then the three turns. An absent one is held at 0. */
export function listDirections(
  { hold }: RelationStatement,
): readonly RelationDirection[] {
  return [hold?.x, hold?.y, hold?.z, hold?.turnX, hold?.turnY, hold?.turnZ].map(
    (one) => one ?? { type: "held", value: 0 },
  );
}
