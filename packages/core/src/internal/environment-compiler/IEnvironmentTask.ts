import type { IEnvironmentStep } from "./IEnvironmentStep";

/** A step of one entry in a compilation. */
export interface IEnvironmentTask {
  /** The step. */
  readonly step: IEnvironmentStep;

  /** The entry's id. */
  readonly entry: string;

  /** The part of the entry that its paths start at. */
  readonly section: "content" | "place";

  /**
   * What the step was made from. The same source, keys and inputs give the same
   * result, so it is then not computed again.
   */
  readonly source: unknown;
}
