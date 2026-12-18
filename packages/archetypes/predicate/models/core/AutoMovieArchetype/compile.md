# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the declared model to `AutoMovieCoreModelCompiler.compile` and wraps the compiled model in `AutoMovieArchetype`; the family supplies only its declaration.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The static method calls only the core model compiler and constructs the archetype holder; no private calculation is moved or hidden behind this path.
