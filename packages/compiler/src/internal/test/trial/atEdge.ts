import type { IAutoMovieInstantEdge } from "@automovie/interface";

/** The begin or the end of a statement, or some seconds after it. */
export function atEdge(statement: string, side: "begin" | "end", offset?: number): IAutoMovieInstantEdge {
  return { type: "edge", statement, side, ...(offset === undefined ? {} : { offset }) };
}
