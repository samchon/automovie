# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.travel

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.travel` returns the resolved travel of an articulation at the current pose, including followers, or lists the articulations when the id is unknown; `AutoMovieArchetype.test.ts` checks the posed door hinge travel and `AutoMovieArchetypeWheelService.test.ts` checks the fastener turn's admitted travel.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Reads the resolved articulation travel produced by the core compiled model pose.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Reads the travel and its refusal from the core compiled model pose's `travel`; Archetypes holds no lookup or travel law of its own.
