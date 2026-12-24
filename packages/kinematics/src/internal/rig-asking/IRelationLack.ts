/** Why the values of some coordinates make no box over which a relation can be proven. */
export interface IRelationLack {
  /** What is missing, as a sentence. */
  readonly missing: string;
  /** Whether the question itself has no answer. Else the proof does not reach so far. */
  readonly untested: boolean;
}
