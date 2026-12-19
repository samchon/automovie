# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.holdsBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Answers whether the performer's occurrence entry holds the named ball by consulting the compiler's entry-hold predicate; the compiler owns the entry state.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the entry holds list and ball name to holdsEntryProp without reading poses or evaluating motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.holdsBall: Answers whether the performer's occurrence entry holds the named ball by consulting the compiler's entry-hold predicate; the compiler owns the entry state. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court holdsBall reads the entered holding hand for the named ball") exercises `AutoMovieMotionHumanCourt.holdsBall` directly and asserts that court holdsBall reads the entered holding hand for the named ball.
