# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes aim, release and follow-through phases with side-on body, sight, bow aim and arrow release custody; the compiler solves the loose and string snap.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal delay 0.1, release 0.04 and follow-through 0.35 defaults, sight-line targets and bow string drive keys from authored values, without computing arrow flight or string speed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanArchery.loose` keeps its promise: Composes aim, release and follow-through phases with side-on body, sight, bow aim and arrow release custody; the compiler solves the loose and string snap. The SDK test coverage in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
