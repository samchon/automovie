# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.leanInto

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the lean into a sustained force as a `balanceLeanInto` operation carrying the authored force, leaning part and window for the Motion compiler to resolve against the planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal `balanceLeanInto` declaration with its props unchanged and reaches no helper or calculation; the compiler computes the balance outcome.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"leanInto declares force, weight and partner-load balance requests by root or trunk"` in `packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts` constructs `AutoMovieMotionHumanBalance.leanInto` for force, weight, and partner-load inputs by `root` and `trunk`, verifies the emitted `balanceLeanInto` declarations, and admits them through `AutoMovieCompiler.motion.program`. Played balance displacement and oversized-force refusal are not exercised by this unit test.
