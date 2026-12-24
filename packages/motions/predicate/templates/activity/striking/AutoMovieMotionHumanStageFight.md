# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `moveHeld` carries the prop along the author's keys over the entered base, so a flourish plays over a stand or a walk.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Frame, path and four durations are given. The way between the keys and the arm that follows are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-stage-prop-figure-eight` asks for the stroke's order, the sword's point on the authored mark at the accent, a held sword and planted soles.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `moveHeld` goes from the prop's entry pose to a display pose and back, over any other action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The display pose and three durations are given, and the entry pose is read from the prop itself as a frame target.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-prop-cue` asks for `accent` before `restore`, the sword at its display pose from the one to the other, the sword back where it started at the end and in the hand at both.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.slap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Touch.touch` with a flat palm on the partner's live mark, and the partner's reaction hangs on its `ready`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, hand, delay and three durations are given. The template adds the palm and the flat hand that name the act.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-slap` asks for the right palm's skin on the partner's left jaw at `ready`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.backhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same contact with the back of the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the surface differs from `slap`, and the target's normal stays as the author wrote it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-backhand` asks for the right hand's back on the partner's right jaw at `ready`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.poke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A touch with the pointing index tip repeats between two marks.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Contact mark, withdrawn mark, count and durations are given. The repeat divides the hold in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-poke` asks for the right index tip on the partner's sternum at `ready` and for a tip that comes off it and back before it relaxes.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.shove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A touch lays one flat palm, or both when a second mark is given, on the partner.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The marks, the hand, the delay and the durations are the author's. The palm may turn about its normal, which the template declares as a freedom.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-shove` asks for the right palm on the partner's sternum at `ready`, and `stagefight-shove-both` for both palms on the two shoulders.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageSlap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach passes the palm by the partner's live mark and returns, over the entered base.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clearance is a share of the performer's own hand off the mark: the author's, or half a hand when he names none. The arm that passes there is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-slap` measures the palm at least half a hand off the jaw from `ready` to `strokeEnd` and no farther at `ready`, each within the film's site tolerance. `stagefight-stage-slap-wide` asks the same of a whole hand.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stagePalmStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike of the palm with a feint outcome is the action, through the private `feint` form that the headbutt shares.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, share of the delivery, speed and both durations are given. Where the hand stops follows from the share in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-palm-strike` asks for a palm that comes at least 15 centimetres nearer until it is shown and stays off the partner's sternum from `launch` to `recovered`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageHeadbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same feint is carried by the forehead without a limb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, share, speed and durations are given, and the bend of trunk and neck is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-headbutt` asks for a forehead that comes at least 5 centimetres nearer until it is shown and stays off the partner's nose bridge from `launch` to `recovered`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
