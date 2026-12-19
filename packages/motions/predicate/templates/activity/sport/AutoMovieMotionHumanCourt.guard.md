# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the defender's travel along a gap from the attacker toward the protected point, gaze at the sternum and optional raised contest arm; the compiler solves the guarding gait and contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtGuard, which writes literal part shares, the default guard reaction range, proportional line and contest arm targets, without computing guard positions.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.guard promises a defender who follows a moving attacker and settles the requested gap from it, between the attacker and the protected point. The feature case `court-guard` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` has the attacker walk from 3 m ahead to (1, 0, 1.8) while the defender guards the basket behind it with a 1 m gap for 3 s, and requires the two hips to stand 1 m apart on the floor, within the site tolerance, at the film's end.
