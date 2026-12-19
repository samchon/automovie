# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the Motion compiler's prepared action for a hand working a mechanism or inserting a held prop; the compiler solves the reach, grip-drive stroke, force and optional balance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/affordance/prepareHumanOperation.ts#prepareHumanOperation`, which selects the insert path or builds the operate phases and operands from `strikeTarget`, `declareHumanMechanism`, `declareHumanOperateClock`, `bindHumanOperateBalance` and the compiled `OPERATE` declaration (prepared through `src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). These helpers only map authored kind, target and timing data into declarations; no measurement or fit is calculated here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanAffordance.operate: Motion primitive. It returns the Motion compiler's prepared action for a hand working a mechanism or inserting a held prop; the compiler solves the reach, grip-drive stroke, force and optional balance. The concrete case `affordance-button` in `packages/motions/src/executable/cases/feature/affordanceFeatures.ts` exercises `AutoMovieMotionHumanAffordance.operate` through the public motion composition.
