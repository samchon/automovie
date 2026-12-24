import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { Rigs } from "./Rigs";
import { retainedRigs } from "./retainedRigs";

export function rigsOf(reader: Reader): Rigs | undefined {
  const bound: Reader & { readonly [retainedRigs]?: Rigs } = reader;
  return bound[retainedRigs];
}
