/**
 * A clearance subject: any placed entity's colliders (a prop, a vehicle, an
 * animal, a tree).
 */
export interface IAutoMovieMotionHumanClearanceEntity {
  /** The variant's tag. */
  type: "entity";

  /** The entity. */
  entity: string;
}
