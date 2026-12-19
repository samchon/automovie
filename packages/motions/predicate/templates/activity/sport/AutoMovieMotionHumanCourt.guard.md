# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the defender's travel along a gap from the attacker toward the protected point, gaze at the sternum and optional raised contest arm; the compiler solves the guarding gait and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtGuard, which writes literal part shares, the default guard reaction range, proportional line and contest arm targets, without computing guard positions.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.guard: Composes the defender's travel along a gap from the attacker toward the protected point, gaze at the sternum and optional raised contest arm; the compiler solves the guarding gait and contacts. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court guard prepares the guarded separation from the attacker") exercises `AutoMovieMotionHumanCourt.guard` directly and asserts that court guard prepares the guarded separation from the attacker.
