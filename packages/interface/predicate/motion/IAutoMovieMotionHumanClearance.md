# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.Subject

## @evidence contracts/development/design.md#principled-representation

A closed tagged union of what a part must clear: the performer's own bones, any placed entity, another performer, or the scene's obstacles, each read through the one collider placement its owner has.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four members.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IOwn

## @evidence contracts/development/design.md#principled-representation

The performer's own bones by name, so a part can be kept clear of chosen segments of its own body.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the bones.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IEntity

## @evidence contracts/development/design.md#principled-representation

Any placed entity by id (a prop, a vehicle, an animal, a tree), its colliders read where the performance places it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the entity.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IPerformer

## @evidence contracts/development/design.md#principled-representation

Another performer by subject, kept separate from `IEntity` because a performer takes the partner margin.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag and the subject.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IObstacles

## @evidence contracts/development/design.md#principled-representation

The scene's obstacles as one subject, read from the context's obstacle list.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The tag alone.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IQuery

## @evidence contracts/development/design.md#principled-representation

A query names the parts, the subjects, the posture and the second, so a distance is a pure reading of a posture without planning anything.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four fields.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IDistance

## @evidence contracts/development/design.md#principled-representation

One signed distance per part and subject, negative inside, as the exact convex distance gives it.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The part, the subject as given and the distance.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IKeep

## @evidence contracts/development/design.md#principled-representation

A margin kept over a window of the act's instants by moving only the named non-arm parts' free joints, with the defaults' margins when none is stated. An arm and its held prop are cleared by the arm planner (`IAutoMovieMotionHumanReach.IArm.keep`), so the keep has no field for them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the parts, the subjects, the margin and the two instants.

# src/motion/IAutoMovieMotionHumanClearance.ts#IAutoMovieMotionHumanClearance.IPoint

## @evidence contracts/development/design.md#principled-representation

A point of a step's vertical plane, distance along the step and height, the two coordinates the swinging foot's clearing path is solved in.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers.
