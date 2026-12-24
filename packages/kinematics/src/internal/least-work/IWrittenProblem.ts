import type { IProblemView } from "./IProblemView";

/** A problem as text, with what is needed to take its answer over. */
export interface IWrittenProblem {
  /** Equal for two problems whose answers follow from one another. */
  readonly text: string;

  /** How it was written. Its frame has the sign that the text counts on. */
  readonly view: IProblemView;
}
