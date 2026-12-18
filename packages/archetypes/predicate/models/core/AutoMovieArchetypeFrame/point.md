# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.point

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates mapping a local point through the rigid frame to `AutoMovieCoreRigidTransform.preparePoint` and invokes the returned core reader.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only passes the frame position, rotation and local point to the core rigid transform service; no point computation lives here.
