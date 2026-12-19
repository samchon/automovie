# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.holdsBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Answers whether the performer's occurrence entry holds the named ball by consulting the compiler's entry-hold predicate; the compiler owns the entry state.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the entry holds list and ball name to holdsEntryProp without reading poses or evaluating motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.holdsBall` keeps its promise: Answers whether the performer's occurrence entry holds the named ball by consulting the compiler's entry-hold predicate; the compiler owns the entry state. The namespace SDK cases in `packages/motions/src/executable/cases/feature/catchFeatures.ts` (catchFeatures) and `packages/motions/src/executable/cases/feature/courtFeatures.ts` (courtFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
