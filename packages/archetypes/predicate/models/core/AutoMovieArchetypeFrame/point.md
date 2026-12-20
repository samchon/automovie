# src/models/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.point

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFrame.point` maps a local point through the frame's rotation and translation; `AutoMovieArchetypeFrame.test.ts` checks a quarter-turned frame's point mapping against the hand-derived position.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates mapping a local point through the rigid frame to `AutoMovieGeometryRigidTransform.preparePoint` and invokes the returned core reader.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only passes the frame position, rotation and local point to the core rigid transform service; no point computation lives here.
