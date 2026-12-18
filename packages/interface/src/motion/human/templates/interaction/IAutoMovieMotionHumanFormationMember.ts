import type { IAutoMovieMotionMovementGroup } from "../../../command/movement/IAutoMovieMotionMovementGroup";

/**
 * A frame that goes where one member of a moving group goes, from their own
 * starting mark.
 *
 * Give every member of the group the same `group`, so it is planned once.
 */
export interface IAutoMovieMotionHumanFormationMember {
  /** The discriminator. */
  kind: "member";

  /** The group and what keeps its members apart and together. */
  group: IAutoMovieMotionMovementGroup;

  /** The member's subject id. */
  subject: string;
}
