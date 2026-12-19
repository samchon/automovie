# src/primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the Motion compiler's prepared action for a hand working a mechanism or inserting a held prop; the compiler solves the reach, grip-drive stroke, force and optional balance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/affordance/prepareHumanOperation.ts#prepareHumanOperation`, which selects the insert path or builds the operate phases and operands from `strikeTarget`, `declareHumanMechanism`, `declareHumanOperateClock`, `bindHumanOperateBalance` and the compiled `OPERATE` declaration (prepared through `src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). These helpers only map authored kind, target and timing data into declarations; no measurement or fit is calculated here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanAffordance.operate` keeps its promise: Motion primitive. It returns the Motion compiler's prepared action for a hand working a mechanism or inserting a held prop; the compiler solves the reach, grip-drive stroke, force and optional balance. The SDK cases `affordance-button`, `affordance-knob`, `affordance-drawer` and `affordance-door` in `packages/motions/src/executable/cases/feature/affordanceFeatures.ts` exercise the hand meeting the mechanism, the ready-to-stroke order, the options of each mechanism and the shared motion bounds of joint limits, clearance, continuity and determinism.
