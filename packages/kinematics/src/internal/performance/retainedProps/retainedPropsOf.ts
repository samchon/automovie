import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { retainedProps } from "./retainedProps";
import type { IRetainedProps } from "./IRetainedProps";

export function retainedPropsOf(reader: Reader): IRetainedProps | undefined {
  const owner: Reader & { readonly [retainedProps]?: IRetainedProps } = reader;
  return owner[retainedProps];
}
