import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { retainedRigs } from "./retainedRigs";
import type { Rigs } from "./Rigs";

export function rigsOf(reader: Reader): Rigs | undefined {
  const bound: Reader & { readonly [retainedRigs]?: Rigs } = reader;
  return bound[retainedRigs];
}
