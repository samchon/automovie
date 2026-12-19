# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-foot jump shot with gather, takeoff, release, follow, touchdown and stood phases, lifted held ball and release toward target; the compiler solves the jump, arm and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtShot and declareCourtShot, which write literal default apex, depth, push, air shares, ground shares and jump-shot key table entries from authored options and the aerial course helper, without computing the jump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.jumpShot: Composes a two-foot jump shot with gather, takeoff, release, follow, touchdown and stood phases, lifted held ball and release toward target; the compiler solves the jump, arm and ball flight. The concrete case `court-jump-shot` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` exercises `AutoMovieMotionHumanCourt.jumpShot` through the public motion composition.
