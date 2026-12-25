# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.bow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bow` returns one course in which the body stands, leans over the hips, stays and rises over feet that stay.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It states 0.3 s of standing when none is given and a chosen lean tolerance of 4 degrees (`AutoMovieMotionBow.ts:55`, `127`). Required: take the time and the tolerance from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `bow`; only the staged cases use it. Required: play it through the SDK and check the moments, the lean and the weight. The suite was not run in this review.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.curtsy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`curtsy` returns one course in which a foot goes behind, the hips sink and rise and the foot comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses 0.3 s of standing, 0.3 and 0.15 legs of the foot's way and 0.3 s of settling when none are stated (`AutoMovieMotionBow.ts:98`, `110`). Required: take these from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `curtsy`. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false
