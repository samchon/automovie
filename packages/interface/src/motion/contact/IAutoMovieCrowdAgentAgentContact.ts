/** Another agent overlapped in a contact. */
export interface IAutoMovieCrowdAgentAgentContact {
  /** Selects the input agents array. */
  kind: "agent";

  /** Other agent's zero-based index in the original input order. */
  index: number;
}
