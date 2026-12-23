import type { IAutoMovieJointNaming } from "./IAutoMovieJointNaming";

/** The joints of one kind of body and the names that files give them. */
export interface IAutoMovieJointRig<Joint extends string = string> {
  /** Each joint's parent, or `null` for a root. */
  parents: Readonly<Record<Joint, Joint | null>>;

  /** Joints that decide between conventions before all others do. */
  main: ReadonlySet<Joint>;

  /** Known conventions. Their order decides nothing. */
  namings: readonly IAutoMovieJointNaming<Joint>[];

  /**
   * Brings the spellings of one name together before the conventions read it.
   * Names are compared as written if it is absent.
   */
  canonicalize?: (name: string) => string;
}
