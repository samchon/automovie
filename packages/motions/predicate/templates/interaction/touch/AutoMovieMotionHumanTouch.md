# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` for each hand, with a shape of the hand and a repeated stroke where they are stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands with their surfaces and targets, a staged miss, the delay, the shape, the stroke and the lengths are parameters. The strokes spread evenly over the hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `touch-self-*` cases ask for a fingertip or a palm on its region from `ready` to `relax` and for the other hand away. Of the `touch-partner-*` cases the taps ask for a palm that stays on the partner's shoulder, and the pats for a palm that lies on it at each pat and is lifted between them. `touch-staged-miss` asks for a palm that keeps the stated distance from the cheek.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkHead` that brings the mouth to its target and follows it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the gap, the lean and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `touch-kiss-cheek` asks for the mouth on the partner's cheek from `ready` to `relax`. The partner stands still in it.

Unproven: a face that moves, and the case, which is written, not run. Repair: a partner who turns the head in `touchFeatures.ts`, and a run when the engine is finished.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` to this role's frame of a `Meeting.share`, with the glass carried where one is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the cast, the width, an optional place and the lengths are parameters. `FIVE_PLACEMENTS` states the height and the facing of each kind, and the compiler reads the height from both bodies.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `touch-high-five-high`, `-low` and `-fist` ask for joined palms or fists at one shared second, over the shoulder, under the breastbone and between the shoulder and the hips. `-later-arrival` asks for a contact that waits for the later partner, and `touch-toast-glasses` for two rims that meet while each glass stays in its hand.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.handOnHeart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `touch` with the palm of the stated side on the left chest.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and the three lengths are parameters. The place is the one the description names.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `touch-hand-on-heart` and `-left` ask for the palm flat on the left chest from `ready` to `relax`.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` that brings the pad of the index finger to the mouth and leaves it there.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side and both lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `touch-blown-kiss` and `-left` ask for the fingertip on the mouth from `ready` to `send`.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKissSend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A flat hand and one `reachArm` of the palm to the authored frame.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The side, the frame and the lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `touch-blown-kiss` and `-left` ask for a palm that lies on the stated frame through the hold, clear of the mouth, and for a send after the touch.

Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
