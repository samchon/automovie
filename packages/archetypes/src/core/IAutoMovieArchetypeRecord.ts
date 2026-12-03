import type { IAutoMovieArchetypeRecords } from "./IAutoMovieArchetypeRecords";

/** One producer record: any record of the registry, discriminated by its `kind`. */
export type IAutoMovieArchetypeRecord =
  IAutoMovieArchetypeRecords[keyof IAutoMovieArchetypeRecords];
