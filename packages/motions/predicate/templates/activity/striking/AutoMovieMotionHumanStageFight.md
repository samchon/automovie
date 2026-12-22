# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageProp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `moveHeld` carries the prop along the author's keys over the entered base, so a flourish plays over a stand or a walk.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Frame, path and four durations are given. The way between the keys and the arm that follows are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-stage-prop-figure-eight` checks the stroke's order, the sword's point on the authored mark at the accent, a held sword and planted soles.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.propCue

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `moveHeld` goes from the prop's entry pose to a display pose and back, over any other action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The display pose and three durations are given, and the entry pose is read from the prop itself as a frame target.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `weapon-prop-cue` checks `accent` before `restore` with the sword held at both. The display pose itself is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.slap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Touch.touch` with a flat palm on the partner's live mark, and the partner's reaction hangs on its `ready`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, hand, delay and three durations are given. The template adds the palm and the flat hand that name the act.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-slap` checks the right palm's skin on the partner's left jaw at `ready`.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.backhand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same contact with the back of the hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the surface differs from `slap`, and the target's normal stays as the author wrote it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-backhand` checks the right hand's back on the partner's right jaw at `ready`.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.poke

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A touch with the pointing index tip repeats between two marks.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Contact mark, withdrawn mark, count and durations are given. The repeat divides the hold in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-poke` checks the right index tip on the partner's sternum at `ready`. The second poke is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.shove

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A touch lays one flat palm, or both when a second mark is given, on the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The marks, the hand, the delay and the durations are the author's. The palm may turn about its normal, which the template declares as a freedom.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-shove` checks the right palm on the partner's sternum at `ready`. A shove with both hands is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageSlap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach passes the palm by the partner's live mark and returns, over the entered base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The clearance is half of the performer's own hand, declared as a share off the mark. It is the safety rule of the act and not a parameter.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-slap` measures the palm at least half a hand off the jaw from `ready` to `strokeEnd` and no farther at `ready`, each within the film's site tolerance.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stagePalmStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One weapon strike of the palm with a feint outcome is the action, through the private `feint` form that the headbutt shares.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, share of the delivery, speed and both durations are given. Where the hand stops follows from the share in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-palm-strike` checks that the palm stays off the partner's sternum from `launch` to `recovered`. That it moves toward the partner at all is not asked.

# src/templates/activity/striking/AutoMovieMotionHumanStageFight.ts#AutoMovieMotionHumanStageFight.stageHeadbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same feint is carried by the forehead without a limb.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Mark, share, speed and durations are given, and the bend of trunk and neck is the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `stagefight-stage-headbutt` checks that the forehead stays off the partner's nose bridge from `launch` to `recovered`. That it moves toward the partner at all is not asked.
