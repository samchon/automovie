import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IRetainedProps } from "./IRetainedProps";
import { retainedProps } from "./retainedProps";

export function retainedPropsOf(reader: Reader): IRetainedProps | undefined {
  const owner: Reader & { readonly [retainedProps]?: IRetainedProps } = reader;
  return owner[retainedProps];
}
