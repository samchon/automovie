# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.grips

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the two stations of a pair of hands on a bar as offsets from the bar's own site. The pull-up, the hanging knee raise and authors who hang somebody elsewhere give them to `Base.support` as the hands' targets.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each station is half the authored width to one side, with one of four constant quarter turns for the overhand and the underhand grip. The place of the bar and the arms that reach it stay with the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The three `bar-pull-up-*` cases measure the distance between the two grip centres at `hang` against the authored width within the film's site tolerance, and that both palms look ahead in the overhand grip and back in the underhand one.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` bears the body on gripping hands and on the soles before `grip` and after `landed`. Posture keys pull to `top` and lower to `bottom` in a declared cycle, and the ways onto and off the bar are optional phases.

Broken: the chin over the bar is reached by three preferred arm angles, not stated, and the shoulders rise to a far bar by a share of their range. Repair: a named place of the body at a stated distance from a frame at a key of a support, and shoulders that rise with a hand on its way to a support. The engine lacks both, and both places are tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Shoulder, elbow, spread, count and every second are the author's, with `PULLS` for the arms of the two grips and the shrug as a share of the performer's own range. The keys are preferences: the stations of the hands have the last word, so a wide grip leaves the arms as far off the plumb line as it needs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `bar-pull-up-overhand`, `-underhand` and `-small`, the last by the smallest woman, check the order from `grip` through two repetitions to `stood`, the chin over the bar at both tops and at least 20 cm under it in every hang, both hands gripping the apparatus from `grip` to `landed`, and a standing end. `bar-stay-hanging` leaves the exit out and checks that both hands still grip and the body hangs at the end of the film.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same hung set as the pull-up with an overhand grip. Its key raises both thighs level and bends the knees, with the elbows straight.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The level thighs are a constant 90 degrees of the hips, which is the exercise's own form, and the bend of the knees is a parameter. Nothing is solved here.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-hanging-knee-raise` checks the order of two raises and lowerings, a hip flexion of 90 degrees at each `raised` within the refinement tolerance on both thighs, and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.dip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The set bears on a palm at each bar's site in place of a grip. Its keys lower to square elbows with a pitched trunk and press up to straight arms.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The square elbow is a constant of the exercise and the pitch is authored. The two bars are sites the author names, read as they stand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-dip` checks the order from `grip` and `support` through two dips to `stood`, both hands bearing on the apparatus from `support` to `landed`, elbows about square at each bottom and straight at each top, a neck that rises by 10 cm between them, and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.supportedKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It combines the borne hands of the dip with the raised-knee key of the hanging raise, in the same cycle between two stations.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Level thighs and straight elbows are constants of the exercise, and the knees' bend, the count and the seconds are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-supported-knee-raise` checks the order of two raises and lowerings between `support` and `landed`, both hands bearing throughout, both hips at 90 degrees at each `raised` and a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
