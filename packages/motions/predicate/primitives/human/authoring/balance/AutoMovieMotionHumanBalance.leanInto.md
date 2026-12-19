# src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.leanInto

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the lean into a sustained force as a balanceLeanInto operation carrying the authored force, leaning part and window for the Motion compiler to resolve against the planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal balanceLeanInto declaration with its props unchanged and reaches no helper or calculation; the compiler computes the balance outcome.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBalance.leanInto declares: It declares the lean into a sustained force as a balanceLeanInto operation carrying the authored force, leaning part and window for the Motion compiler to resolve against the planted feet. The public SDK test packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts ("AutoMovieMotionHumanBalance declarations", "leanInto balances a sustained force by root or trunk and refuses too large a force") compiles AutoMovieMotionHumanBalance.leanInto for force, weight and partner load variants, checks root and trunk displacements, the oversized-force base refusal with range, and shared verdicts and determinism.
