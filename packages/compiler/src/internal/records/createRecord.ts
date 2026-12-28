import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import { NO_OWNERS } from "./NO_OWNERS";

/** Make a record that holds no answer yet. */
export function createRecord(
  query: IQuery,
  entry: string,
  version: string,
  key: IAutoMovieCompilerContentKey<unknown>,
): IRecord {
  return {
    query,
    entry,
    address: null,
    beside: null,
    version,
    key,
    edges: [],
    lent: [],
    answer: null,
    digest: null,
    serial: 0,
    trace: 0,
    verified: 0,
    durability: 0,
    scope: null,
    installation: "",
    used: 0,
    readers: 0,
    spine: null,
    busy: false,
    released: false,
    owners: { input: NO_OWNERS, edges: NO_OWNERS, answer: NO_OWNERS },
  };
}
