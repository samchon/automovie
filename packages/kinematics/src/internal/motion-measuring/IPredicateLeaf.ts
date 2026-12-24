import type { IMeasurePredicate } from "./IMeasurePredicate";

/** A part of a predicate that has no parts of its own. */
export type IPredicateLeaf = Extract<IMeasurePredicate, { readonly holds: boolean }>;
