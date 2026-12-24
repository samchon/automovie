import type { RelationStatement } from "./RelationStatement";

/** What a relation states for one of its six directions. */
export type RelationDirection = NonNullable<NonNullable<RelationStatement["hold"]>["x"]>;
