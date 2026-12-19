# src/primitives/human/law/AutoMovieMotionHumanActionRow.ts#AutoMovieMotionHumanActionRow.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a narrowed action law from src/internal/action-row/actionRowOf.ts#actionRowOf that fixes the named parameters and forwards resolve, plan, demands and plants callbacks to the supplied law.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanActionRow.of delegates to actionRowOf, which merges fixed parameters and delegates each callback to the original law's callback; the law's declarations are executed by the Motion compiler and no calculation is evaluated in this wrapper.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanActionRow.of declares: Returns a narrowed action law from src/internal/action-row/actionRowOf.ts#actionRowOf that fixes the named parameters and forwards resolve, plan, demands and plants callbacks to the supplied law. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
