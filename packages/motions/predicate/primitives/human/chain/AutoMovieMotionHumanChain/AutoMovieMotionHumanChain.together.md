# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Joins performers' chains into a shared act through src/internal/human-action-chain/joinHumanActionChains.ts#joinHumanActionChains, building parallel sequence declarations and a play callback for each role.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanChain.together delegates to joinHumanActionChains, which checks for a duplicate performer, then emits the player prefixes and shared play parts as composition declarations; all motion preparation stays with the Motion compiler.
