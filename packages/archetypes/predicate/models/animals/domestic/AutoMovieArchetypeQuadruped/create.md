# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeQuadruped.create` selects the requested species producer and delegates the parameters and seed to it; the selected producer draws dimensions with Core, declares the shared quadruped body and its species parts, and compiles through `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The dispatcher only switches on the kind and returns the selected producer's result or a refusal listing the known kinds; no model calculation is performed here.
