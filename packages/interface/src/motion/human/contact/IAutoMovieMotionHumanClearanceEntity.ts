/**
 * A clearance subject: any placed entity's colliders (a prop, a vehicle, an
 * animal, a tree).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanClearanceEntity {
  /** The variant's tag. */
  type: "entity";

  /** The entity. */
  entity: string;
}
