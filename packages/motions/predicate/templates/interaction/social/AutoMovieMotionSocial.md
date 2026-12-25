# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.pinkyPromise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pinkyPromise` returns one act in which the two little fingers meet, hook, stay, optionally shake and stamp, and part, each phase following the one before it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function assembles the author's grips, shake, stamp and returns into primitive statements; it holds no default, no store and no number of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:63-75` plays one take that stays hooked and stamps; `shake`, a non-empty `closes`, `bearings`/`balanced` and the continuity at the joins are not observed. Required: play each option through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`rockPaperScissors` returns one act of beats followed by the two signs, shown at the same instant, and the returns.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The number of beats, the signs and the places are the author's; the function only orders the statements.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:77-99` plays two and three beats and open signs; `returns` is empty so the way back is never observed, `stance` is empty, and two unequal signs are not shown. Required: play a take with returns, a stance and different signs. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.secretHandshake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`secretHandshake` returns one act that draws the authored contacts in their order and then returns the ends.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every contact, its pose and its way back are inputs; the function adds no value of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:101-116` plays draws and returns with an `UNSTATED` pose and `closes: null`; a posed or gripping contact, the effect of `loads` and the continuity between contacts are not observed. Required: play them through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.chestBump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`chestBump` returns one act of the jump of both bodies, the meeting in the air and the landing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Heights, times and meeting places are stated by the author; the function adds no physical value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:118-145` plays one meeting with share 0.5; another share, `turns` and `lasts` other than `null`, and several meetings are not observed. Required: play each of them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.crowdNavigate

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`crowdNavigate` returns one act of the walker's steps with the authored gaps and shown poses beside them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The steps, gaps and poses are inputs and no route, clearance or avoidance is computed here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:147-165` does not assert the effect of a gap or a yield, and a take without `shows` or parts is not observed. Required: assert the distances that the gap keeps and play the options separately. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.turnToSpeaker

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turnToSpeaker` returns one act that turns the gaze and the authored parts of the body to the speaker.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Facings, shares and times are the author's; the function computes no angle.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:167-179` passes `pivot: null`, so the turn about a pivot is never observed. Required: play a take with a pivot and check the trunk. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.doubleTake

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`doubleTake` returns one act of the first look, the looks back and the shown reaction in order.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Looks, pauses and poses are stated by the author; the function only chains them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:181-192` plays takes and shows once; several looks of one take and a reported finding for a look that cannot be reached are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/social/AutoMovieMotionSocial.ts#AutoMovieMotionSocial.peek

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`peek` returns one act of the lean, the looks, the rest at the edge and the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lean, the edge, the looks and the times are inputs with no default in the function.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSocial.test.ts:194-211` passes an empty `stance` and no take with empty `returns` or `rests`. Required: play a stance and the empty options. The suite was not run in this review.

- satisfied: false
