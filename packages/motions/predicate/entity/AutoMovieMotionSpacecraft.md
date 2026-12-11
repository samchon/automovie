# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.IResult

## @evidence contracts/development/common.md#meaningful-documentation

A spacecraft outcome carries the prepared pose, an available held entry or explicit absence.

## @evidence contracts/development/design.md#principled-representation

A diagnosed trajectory failure can carry an authored entry independently of admission.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Both branches use the normal result and entity-plan types.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.IError

## @evidence contracts/development/common.md#meaningful-documentation

Spacecraft findings retain the orbit and transfer kernels' exact causes.

## @evidence contracts/development/design.md#principled-representation

The numeric value, axis and repair range remain available alongside the world witness.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The motion adapter reuses the orbit engine's error vocabulary.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbit

## @evidence contracts/development/common.md#meaningful-documentation

An invalid element set retains its clock address and the originating kernel error.

## @evidence contracts/development/implementation.md#principled-implementation

The elements alone may fail to define any placed state. Such a refusal has no pose plan.

## @evidence contracts/development/implementation.md#efficient-algorithms

The element set is admitted and converted once by the orbit kernel.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbitFromState

## @evidence contracts/development/common.md#meaningful-documentation

A failed element conversion identifies the exact authored state position and epoch.

## @evidence contracts/development/implementation.md#principled-implementation

A failed conversion has no realised orbit. Preview can retain the craft's staged placement.

## @evidence contracts/development/implementation.md#efficient-algorithms

The state is converted once before preparing the orbit.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.launch

## @evidence contracts/development/common.md#meaningful-documentation

A refused launch holds the model at the supplied pad and heading.

## @evidence contracts/development/implementation.md#principled-implementation

The pad entry is an authored transform and stays available even when later ascent admission fails.

## @evidence contracts/development/implementation.md#efficient-algorithms

The pad hold is constructed only on refusal.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.land

## @evidence contracts/development/common.md#meaningful-documentation

A failed descent retains the authored entry position and ignition clock in its findings.

## @evidence contracts/development/implementation.md#principled-implementation

Landing attitude depends on the burn solution, so a refusal can identify the entry without claiming to have a complete posed state.

## @evidence contracts/development/implementation.md#efficient-algorithms

One engine admission produces the descent or its exact findings.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.slew

## @evidence contracts/development/common.md#meaningful-documentation

The fixed-position turn yields its entity pose plan in the shared success branch.

## @evidence contracts/development/implementation.md#principled-implementation

The plan preserves the engine clock and authored endpoint attitudes through the usual entity root reader.

## @evidence contracts/development/implementation.md#efficient-algorithms

The attitude plan is prepared once and its samples also provide angular rate.

# src/entity/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.dock

## @evidence contracts/development/common.md#meaningful-documentation

A refused docking with an authored entry attitude retains that entry and its findings.

## @evidence contracts/development/implementation.md#principled-implementation

The witness stays in the target-local staging frame. A held entry does not publish a contact cue.

## @evidence contracts/development/implementation.md#efficient-algorithms

Normal playback and the held entry share the entity plan representation.
