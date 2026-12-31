import type { AutoMovieArchetypeSpanLine } from "../../../primitives/media/AutoMovieArchetypeSpanLine";

/** Pass a taut routed line declaration through without a slack length. */
export function declareSpanLineTaut(input: AutoMovieArchetypeSpanLine.ITautInput): AutoMovieArchetypeSpanLine.ILine {
  return input;
}
