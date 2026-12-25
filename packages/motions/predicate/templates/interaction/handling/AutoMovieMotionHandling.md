# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pickUp` returns one act: the holder takes hold, the thing leaves its support and is brought to where it is carried.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grip, support, times and carry are inputs; keeping the carried place while the thing is held follows the documented meaning of `stays: null`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:56-74` always passes `closes: null`, `stance: UNSTATED` and `stays: 0`; closing members, `support: null`, `carry: null` and a kept place are not observed there. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.takeFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`takeFromCarrier` returns one act in which the holder takes hold and the grip bears the thing that stays with its carrier.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It states `pickUp` without support or way and adds no value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:94-114` passes `closes: null` and `holds: null`; closing members and a finite hold are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`putDown` returns one act: the thing is brought to its place, both hold it, the holder lets go and may come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The approach over the authored `clear` and the other values are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:56-74` passes `opens: null` and `stays: null`; opening members and a finite stay are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.putDownAperture

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`putDownAperture` returns one act that leads the thing through the stated places to its place.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places on the way and the times are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:76-92` passes one place in `through` and no `opens` or `returns`; several places are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.drawFromCarrier

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`drawFromCarrier` returns one act that draws the held thing along its guide to the free place and may carry it on.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Guide, places and times are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:94-114` states `carry`; `carry: null` is not observed. Required: play it. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`ram` returns one act: the tool goes to the mouth, down to its place, stays, drives what it pushes and comes out.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The table that keeps the thing with the tool is built from the two authored depths only.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:154-178` plays `pushes` with `holds: null`; `pushes: null` and a finite `holds` are not observed there. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.feed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`feed` returns one act in which the thing waits, follows the member from its row to row and stays where it is left.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The rows, the member and the times are inputs; the statements follow them without another value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:116-135` states `rest` and a finite `lasts`; `rest: null` and `lasts: null` or 0 are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bring` returns one act that brings all frames to their marks and holds them after the last one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Marks and the stay are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:137-152` checks that `brought` comes with the later end, that `end` follows the stay and that both ends rest at their marks. The suite was not run in this review.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.pour

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`pour` returns one act: the lip comes over the mouth upright, is tipped, stays and is set upright again.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Gap, attitudes and times are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:180-197` passes `stance: UNSTATED`; the stance of the body that tips the vessel is not observed. Required: play a stated stance. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHandling.ts#AutoMovieMotionHandling.play

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`play` returns one act in which each end touches its places in turn, over the supports.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The score and the supports are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionHandling.test.ts:199-216` passes `supports: []` and `stance: UNSTATED`; a borne instrument and a stated stance are not observed. Required: play them. The suite was not run in this review.

- satisfied: false
