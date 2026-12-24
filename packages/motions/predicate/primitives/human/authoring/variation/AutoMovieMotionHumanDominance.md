# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.foot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A side is named for an action: the author's, or else the performer's dominant foot. It is a choice among declared facts, before anything is compiled.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No statistics about people are used.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A left-footed person gets the left foot, a named right foot wins over it, and a person with a left hand and a right foot gets the right one. Both sides are typed, so nothing is left to refuse.

- satisfied: true

# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.hand

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand is the named one or the dominant one of the role.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One value replaces another when it is there.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A left-hander must get the left hand, a named right hand must win, and a partner is read by their own preference.

- satisfied: true

# src/primitives/human/authoring/variation/AutoMovieMotionHumanDominance.ts#AutoMovieMotionHumanDominance.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The authored dominance of a role is returned.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a field of the context.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A person whose hand and foot differ has to get both back as they were authored.

- satisfied: true
