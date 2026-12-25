# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.grip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`grip` returns one join of hand and pistol, not an action (`AutoMovieMotionPistol.ts:73`). Required: move it out of the published motion templates or keep it an internal part of the acts.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the right hand when `side` is absent, the turn of 180 degrees for the left hand and the `firm` hold of the shooting hand (`AutoMovieMotionPistol.ts:73-78`). Required: take these from the author.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls `grip`; only the staged cases use it. Required: play it through the SDK. The suite was not run in this review.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act that brings the pistol to its carriage in both hands and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the right hand, `aim`, 0.6 s of arrival and three quarters of an arm of reach when none are stated, and fixes the closing times and the ready carriages (`AutoMovieMotionPistol.ts:129`, `208-216`, `229`, `248-251`). Required: take these as inputs or cite them as inputs of the body.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts:31-33` only checks that both hands mirror each other; the place of the sights, the eyes and `toward`, `reach` and `arrives` are not observed. Required: play them against values derived from the inputs. The suite was not run in this review.

- satisfied: false

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`fire` returns one act that brings the pistol up, breaks the trigger, kicks and comes back on the mark.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It adds 0.3 s before the break, a recovery of 0.32 s, a stay after 0.1 s, a 2 degree hold, no shot by default and the trigger timing of `triggerDrawn` (`AutoMovieMotionPistol.ts:178-196`, `internal/shooting/triggerDrawn.ts:9-12`). Required: take these from the author and the pistol's declaration.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionPistol.test.ts:35-37` checks mirroring alone; the break, the kick, the launch, the shots and the return to the mark are not observed against expected values. Required: play them. The suite was not run in this review.

- satisfied: false
