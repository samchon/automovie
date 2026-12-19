# src/models/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetype.compile` returns a compiled archetype for a valid declaration and the compiler's findings for an invalid one; `AutoMovieArchetype.test.ts` compiles a minimal bar and refuses a zero-width part, and `archetypeFamilies.test.ts` builds every enrolled family through this entry with the shared model-law checks.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the declared model to `AutoMovieCoreModelCompiler.compile` and wraps the compiled model in `AutoMovieArchetype`; the family supplies only its declaration.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The static method calls only the core model compiler and constructs the archetype holder; no private calculation is moved or hidden behind this path.
