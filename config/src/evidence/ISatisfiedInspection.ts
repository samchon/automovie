/** The `- satisfied:` lines found in one statement document. */
export interface ISatisfiedInspection {
  /** Number of `##` sections read. */
  sections: number;

  /** Every section that does not end with `- satisfied: true`, in source order. */
  problems: ISatisfiedProblem[];
}

/** One section, or a document without a section, that is not kept. */
export interface ISatisfiedProblem {
  /**
   * What is wrong.
   *
   * - `missing`: the section holds no `satisfied` line.
   * - `false`: the section ends with `- satisfied: false`.
   * - `malformed`: a `satisfied` line has another spelling or value, is not the
   *   last line, or is not the only one.
   * - `no section`: the document has no `##` section.
   */
  kind: "missing" | "false" | "malformed" | "no section";

  /**
   * Line to edit: the `satisfied` line, or the heading when there is none.
   *
   * @minimum 1
   */
  line: number;

  /** Heading of the section with its hashes, or the first line of a document without one. */
  heading: string;

  /** Text of a `false` section or the lines of a malformed one, else empty. */
  text: string;
}
