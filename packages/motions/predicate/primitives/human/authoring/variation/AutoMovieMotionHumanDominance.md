# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.foot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A side is named for an action: the author's, or else the performer's dominant foot. It is a choice among declared facts, before anything is compiled.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No statistics about people are used.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A left-hander and a partner are read in the tests. A named foot that overrides the dominant one is tried only for the hand.

# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.hand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand is the named one or the dominant one of the role.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One value replaces another when it is there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A left-hander must get the left hand, a named right hand must win, and a partner is read by their own preference.

# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The authored dominance of a role is returned.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a field of the context.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is used by the two functions above and is tested through them.

# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.other

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The opposite side is named.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two words are exchanged.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Applied twice, it has to give the side it began with.
