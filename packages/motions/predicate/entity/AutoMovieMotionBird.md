# src/entity/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence contracts/development/common.md#meaningful-documentation

The course supplies the body pose and clock. Wing phase and the named rig hinge limits determine whether the pose can show bound wing motion. A valid body rig can replay the course with held wings if the stroke is refused.

## @evidence contracts/development/implementation.md#principled-implementation

The wing law admits the stroke. Each independent wing binding checks its own hinge and the relevant elevation or fold range. A refused stroke disables dependent elevation-range checks. It can still report independently invalid bindings.

## @evidence contracts/development/implementation.md#efficient-algorithms

The rig and wing law prepare once. Sample time reads the course and the admitted hinge travel on the same second. A held-wing reader uses only the course.

# src/entity/AutoMovieMotionBird.ts#AutoMovieMotionBird.flight

## @evidence contracts/development/common.md#meaningful-documentation

The result carries the playable part of the authored course and the placed wing motion or its held pose. A rig that cannot represent a pose leaves a null value.

## @evidence contracts/development/implementation.md#principled-implementation

Course findings refer to the authored course input. Hinges bind to the exact admitted prefix or held starting frame from the engine. Independent wing findings keep their own input paths.

## @evidence contracts/development/implementation.md#efficient-algorithms

The wrapper prepares a single course and wing binding. It builds no substitute trajectory and forwards that preparation to the pose reader.
