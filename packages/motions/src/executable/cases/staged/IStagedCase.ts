import type { compileActs } from "../../../internal/test/staging/compileActs";
import type { placePerson } from "../../../internal/test/staging/placePerson";

/**
 * One use of the public acts, and what it promises.
 *
 * A case is data. Whatever it states has to be reached, and the report of the staging tells
 * whether it was. What an act does not say itself, such as that hips sink, is a required
 * condition among the statements, so nothing beside the report judges a case. A case that states
 * joint angles and lasting contacts alone is unfinished, and the harness names it.
 *
 * A case fits no single body. It names a person only where the size is what it is about, such as
 * a tall one beside a small one. Whoever plays the case chooses the others. So a place that
 * depends on the body comes from its sites, joints and measures, and a thing keeps its own size.
 *
 * Compute no expected value. Name the place, the mark or the frame that the act was given.
 *
 * A place that an act states is compared with the motion within the tolerances of the film, so no
 * condition says it again. A condition states what no act says, such as that another part stays or
 * that hips sink. Its bounds are chosen: they are the least and the most at which a viewer still
 * sees what the case is about, and no measure of how exact the motion is.
 */
export interface IStagedCase {
  /** Unique, in kebab case, beginning with the family. */
  readonly name: string;

  /**
   * True when every person in the case is explicitly fixed so `stage(person)` does not depend on
   * its `person` argument and can be built and played once.
   */
  readonly invariant?: boolean;

  /**
   * The bodies and what they do. It is called when the case is played, because a rig costs a compilation.
   *
   * @param person Who each person is that the case does not name.
   */
  stage(person: IStagedCase.PersonName): IStagedCase.IStage;
}
export namespace IStagedCase {
  /** Name of one of the known people. */
  export type PersonName = Parameters<typeof placePerson>[0]["person"];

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
