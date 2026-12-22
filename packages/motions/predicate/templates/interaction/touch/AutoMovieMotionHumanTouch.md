# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` for each hand, with a shape of the hand and a repeated stroke where they are stated.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hands with their surfaces and targets, a staged miss, the delay, the stroke and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `touch-self-*` cases ask for a fingertip or a palm on its region from `ready` to `relax` and for the other hand away, and the `touch-partner-*` cases for a palm on the partner's shoulder at both instants. The pats between them are not counted, and a miss is asked by the test beside the file.

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `trunkHead` that brings the mouth to its target and follows it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The target, the gap, the lean and the lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `touch-kiss-cheek` asks for the mouth on the partner's cheek from `ready` to `relax`. The partner stands still in it.

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` to this role's frame of a `Meeting.share`, with the glass carried where one is given.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the cast, the width and the lengths are parameters. `FIVE_PLACEMENTS` states the height and the facing of each kind.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `touch-high-five-high`, `-low` and `-fist` ask for joined palms or fists at one shared second, and `-later-arrival` for a contact that waits for the later partner. The height of the meeting is not asked in them.

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.handOnHeart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The play of `touch` with the right palm on the left chest.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The three lengths are parameters. The hand and the place are those the description names.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `touch-hand-on-heart` asks for the palm on the chest from `ready` to `relax`.

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `reachArm` that brings the pad of the index finger to the mouth and leaves it there.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both lengths are parameters. The right hand is stated in the template and not in its description.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `touch-blown-kiss` asks for the fingertip on the mouth from `ready` to `send`.

# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKissSend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A flat hand and one `reachArm` of the palm to the authored frame.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frame and the lengths are parameters. The right hand is the one that `blownKiss` left at the lips.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `touch-blown-kiss` asks for a palm at least 0.15 metres from the mouth in the hold and for a send after the touch. The direction of the palm is not asked.
