# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-foot jump shot with gather, takeoff, release, follow, touchdown and stood phases, lifted held ball and release toward target; the compiler solves the jump, arm and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtShot and declareCourtShot, which write literal default apex, depth, push, air shares, ground shares and jump-shot key table entries from authored options and the aerial course helper, without computing the jump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.jumpShot` keeps its promise: Composes a two-foot jump shot with gather, takeoff, release, follow, touchdown and stood phases, lifted held ball and release toward target; the compiler solves the jump, arm and ball flight. The SDK test coverage in `packages/motions/src/executable/cases/feature/courtFeatures.ts` (courtFeatures) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
