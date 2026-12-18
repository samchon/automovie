# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.holdsBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Answers whether the performer's occurrence entry holds the named ball by consulting the compiler's entry-hold predicate; the compiler owns the entry state.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the entry holds list and ball name to holdsEntryProp without reading poses or evaluating motion.
