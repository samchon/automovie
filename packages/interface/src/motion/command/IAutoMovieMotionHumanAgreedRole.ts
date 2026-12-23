import type { IAutoMovieMotionJointTiming } from "../chain/IAutoMovieMotionJointTiming";
import type { AutoMovieMotionHumanActionKey } from "../human/action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";

/**
 * One role's own timing of a mutual act, before the roles agree.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanAgreedRole<
  Phase extends string = string,
  Alias extends string = never,
> {
  /** The action the role performs, which identifies it before it is planned. */
  readonly action: AutoMovieMotionHumanActionKey;

  /**
   * The role's phases at the least length it can give each. Every role lists
   * the same phases in the same order, with length 0 where it only waits.
   */
  readonly props: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>;

  /**
   * Longer lengths the role cannot give a phase, by the phase's name; none when
   * absent. State only the action's own fixed data, such as a cited greatest
   * duration. A gap that follows from a body, a scene or a joint's limits comes
   * from the compiler's own solve.
   */
  readonly blocked?: Readonly<Partial<Record<Phase, readonly IAutoMovieMotionJointTiming.IBlocked[]>>>;
}
