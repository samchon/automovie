import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";

/**
 * Estimated humps of a camel.
 *
 * A radius is a share of the withers' height, and a distance behind the trunk's
 * middle a share of the trunk's length.
 */
export const CAMEL_CONSTRUCTION: Readonly<AutoMovieArchetypeCamel.IConstruction> = {
  humpRadius: 0.12,
  humpBehind: 0.1,
};
