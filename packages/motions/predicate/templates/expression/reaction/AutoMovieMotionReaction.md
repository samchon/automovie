# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives way over both feet and stands again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses 0.16 s to notice, a share of 1, a chest spread of 3 degrees and the side of the hand signs (`AutoMovieMotionReaction.ts:93-122`, `248`). Required: take these from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `give`; only the staged cases use it. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stagger` returns one act that tips, steps after the weight and stands.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the two steps, the seconds, the lean of a quarter of the first step and the lift of 0.05 legs (`AutoMovieMotionReaction.ts:161-188`, `251`). Required: take these from the author and leave the catch to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `stagger`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/expression/reaction/AutoMovieMotionReaction.ts#AutoMovieMotionReaction.fall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fall` returns one act that falls to the back or the front and stays.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It fixes the beats' seconds, leans, bends and the places of knees and palms (`AutoMovieMotionReaction.ts:214-233`). Required: take them as inputs, as a way of the fall.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `fall`. Required: play both ways through the SDK. The suite was not run in this review.

- satisfied: false
