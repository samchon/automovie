# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`blow` returns one act of wind-up, contact, follow-through and return with the ends that are held up.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every end, target, time and speed is the author's; `delivered` only assembles them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts:39-52` passes `grips: []`, `holds: null` and `goes: null`; a held implement and a way of the body are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`guard` returns one act that takes the guard and keeps it, with the sways and looks on it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Places, times, sways and stance are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts:54-95` passes `sways: []`, `looks: []` and `stance: UNSTATED` and finite `lasts`; sways, looks, a stated stance and `lasts: null` are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`defend` returns one act that reads the attack, puts the ends in place until after the contact and returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The times, the answers and the returns are the author's, and the act changes neither the blow nor its moment.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts:97-114` passes `goes: null` and `stance: UNSTATED`; a way of the body and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.exchange

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exchange` returns one act in which each blow sets out from the contact before and each answer reads its own blow.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The order of the blows and their delays are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStriking.test.ts:116-137` checks the moments of two blows and an answer against the authored delays and the places of the ends at them. The suite was not run in this review.

- satisfied: true
