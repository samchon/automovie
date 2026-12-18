import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/** The entry that a draft is laid out for. */
export interface IEnvironmentScope {
  /** The entry's id, which its result keys start with. */
  readonly entry: string;

  /** `<environment>/<entry>`, which its published names start with. */
  readonly name: string;

  /** Seed of its random streams, derived from its names. */
  readonly seed: string;

  /**
   * Whether some entry's draft has an anchor of this id, such as
   * `house/ground/door/clear/left`. An anchor that is a step's own result is not
   * asked for here.
   */
  readonly drafted: (anchor: string) => boolean;

  /** Report a finding while a step runs. */
  readonly report: (finding: IEnvironmentFinding) => void;
}
