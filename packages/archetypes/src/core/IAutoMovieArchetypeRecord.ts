/**
 * The producer records an archetype may carry, by kind: what a producer family
 * built its model from, published with the model so a reader takes it from the
 * model rather than recovering it from the drawn geometry or the producer's
 * name. A family adds its own record to this registry by declaration merging,
 * each record discriminated by a `kind` equal to its key.
 */
export interface IAutoMovieArchetypeRecords {}

/** One producer record: any record of the registry, discriminated by its `kind`. */
export type IAutoMovieArchetypeRecord =
  IAutoMovieArchetypeRecords[keyof IAutoMovieArchetypeRecords];
