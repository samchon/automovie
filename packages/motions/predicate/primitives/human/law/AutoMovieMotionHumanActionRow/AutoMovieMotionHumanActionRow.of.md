# src/primitives/human/law/AutoMovieMotionHumanActionRow.ts#AutoMovieMotionHumanActionRow.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a narrowed action law from src/internal/action-row/actionRowOf.ts#actionRowOf that fixes the named parameters and forwards resolve, plan, demands and plants callbacks to the supplied law.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanActionRow.of delegates to actionRowOf, which merges fixed parameters and delegates each callback to the original law's callback; the law's declarations are executed by the Motion compiler and no calculation is evaluated in this wrapper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanActionRow.of declares: Returns a narrowed action law from src/internal/action-row/actionRowOf.ts#actionRowOf that fixes the named parameters and forwards resolve, plan, demands and plants callbacks to the supplied law. The public SDK test packages/motions/src/primitives/human/law/AutoMovieMotionHumanActionRow.test.ts ("fixes named parameters over caller input and derives the family from the owner", "carries explicit family and owner callbacks onto the row law") calls of with a fixed parameter, checks resolve sees the overridden value while preserving caller fields, checks plan returns the supplied plan, checks the family derives from the base law's name or uses an explicit family, and checks demands and plants return the supplied callbacks' results.
