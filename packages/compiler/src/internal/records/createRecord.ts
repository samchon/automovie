import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";

const NOTHING: ReadonlyMap<object, number> = new Map();

/** Make a record that holds no answer yet. */
export function createRecord(
  query: IQuery,
  entry: string,
  version: string,
  key: IAutoMovieCompilerRegistry.IKey<unknown>,
): IRecord {
  return {
    query,
    entry,
    address: null,
    beside: null,
    version,
    key,
    edges: [],
    answer: null,
    digest: null,
    serial: 0,
    verified: 0,
    used: 0,
    step: null,
    readers: 0,
    busy: false,
    released: false,
    queued: false,
    visited: false,
    owners: { input: NOTHING, edges: NOTHING, answer: NOTHING },
  };
}
