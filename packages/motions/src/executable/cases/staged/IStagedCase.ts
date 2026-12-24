import type { compileActs } from "../../../internal/test/staging/compileActs";

/**
 * One use of the public acts, and what it promises.
 *
 * A case is data. Whatever it states has to be reached, and the report of the staging tells
 * whether it was. What an act does not say itself, such as that hips sink, is a required
 * condition among the statements, so nothing beside the report judges a case.
 *
 * Compute no expected value. Name the place, the mark or the frame that the act was given.
 */
export interface IStagedCase {
  /** Unique, in kebab case, beginning with the family. */
  readonly name: string;

  /** The bodies and what they do. It is called when the case is played, because a rig costs a compilation. */
  stage(): IStagedCase.IStage;
}
export namespace IStagedCase {
  /** What is compiled. */
  export interface IStage extends Omit<Parameters<typeof compileActs>[0], "gravity"> {
    /**
     * Statements that no motion of these bodies can reach, by their ids from the act on, such
     * as `points/way/aims0/way/points`. The report has to name each as missed, and the motion
     * is drawn all the same. Absent, everything is reached.
     */
    readonly misses?: readonly [string, ...string[]];
  }
}
