# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.stroke

## @evidence contracts/development/common.md#meaningful-documentation

The actuator exposes its actual joint movement and any findings on that movement.

## @evidence contracts/development/implementation.md#principled-implementation

An admitted stroke publishes departure and arrival. A refused motion keeps its available plan and original joint errors, without synthesizing an arrival.

## @evidence contracts/development/implementation.md#efficient-algorithms

The stroke uses the prop articulation's single prepared pose reader and adds timing once.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.drawbridge

## @evidence contracts/development/common.md#meaningful-documentation

The span's motion follows its declared drive and the rig's coupled links.

## @evidence contracts/development/implementation.md#principled-implementation

The bridge uses the actuator's articulated result, including available motion and the constraint that prevented the full pose.

## @evidence contracts/development/implementation.md#efficient-algorithms

The public command composes the shared stroke preparation and uses its existing samples.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.ferrisWheel

## @evidence contracts/development/common.md#meaningful-documentation

The command stages the mounted wheel and follows its authored motor travel.

## @evidence contracts/development/implementation.md#principled-implementation

The rotating wheel uses the same admitted actuator or the available motion and its findings.

## @evidence contracts/development/implementation.md#efficient-algorithms

The wheel's authored stroke reuses shared articulation instead of preparing a separate animation.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.crankSlider

## @evidence contracts/development/common.md#meaningful-documentation

The crank's motor track drives the rig's linked slider.

## @evidence contracts/development/implementation.md#principled-implementation

The crank's result preserves the available articulation with the cause if the mechanism could not fully realize its track.

## @evidence contracts/development/implementation.md#efficient-algorithms

The command retains the same prepared shared stroke and frame evaluation.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.clock

## @evidence contracts/development/common.md#meaningful-documentation

Clock motion stages the authored steps and publishes the completed tick times.

## @evidence contracts/development/implementation.md#principled-implementation

The tick cues belong to admitted tracks. A refused articulation keeps its known motion without emitting successful ticks for rejected tracks.

## @evidence contracts/development/implementation.md#efficient-algorithms

The method composes all tick tracks once and uses the shared articulation result.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.pickAndPlace

## @evidence contracts/development/common.md#meaningful-documentation

The machine and payload share the film clock and named custody events.

## @evidence contracts/development/implementation.md#principled-implementation

The load follows the attached carrier only when the articulation and binding are admitted. A refusal can keep the actual machine motion and the payload at its known entry pose.

## @evidence contracts/development/implementation.md#efficient-algorithms

The same prepared actuator and frame attachment supply the stage's sampling functions.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.crane

## @evidence contracts/development/common.md#meaningful-documentation

Lift, traverse and lowering share the authored carrier phase clock.

## @evidence contracts/development/implementation.md#principled-implementation

The crane's shared handling result can carry the actual machine motion and held load along with an articulation or attachment error.

## @evidence contracts/development/implementation.md#efficient-algorithms

The handling adapter prepares only one carrier plan and one attachment branch.

# src/entity/AutoMovieMotionMachine.ts#AutoMovieMotionMachine.IHandlingResult

## @evidence contracts/development/common.md#meaningful-documentation

The result makes the prepared carrier, load and provenance of any failure available to the caller.

## @evidence contracts/development/design.md#principled-representation

The two outcomes carry the machine and payload plans. Failure records the original articulation or attachment findings and may hold the load at the available placement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Using the existing placed plans keeps the review data and playback contract together.
