# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.grips

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It names the two stations of a pair of hands on a bar as offsets from the bar's own site. The pull-up, the hanging knee raise and authors who hang somebody elsewhere give them to `Base.support` as the hands' targets.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each station is half the authored width to one side, with one of four constant quarter turns for the overhand and the underhand grip. The place of the bar and the arms that reach it stay with the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `bar-pull-up-overhand` and `bar-pull-up-underhand` measure the distance between the two grip centres at `hang` against the authored 0.6 m and 0.4 m within the film's site tolerance. The way the palms face in each grip is not asked.

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` bears the body on gripping hands and on the soles before `grip` and after `landed`. Posture keys pull to `top` and lower to `bottom` in a declared cycle, and the ways onto and off the bar are optional phases.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Shoulder, elbow, spread, count and every second are the author's. The hang is a constant posture of straight joints, and the height of the pull is what those angles give under the fixed hands in the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The two `bar-pull-up-*` cases check the order from `grip` through two repetitions to `stood`, both hands gripping the apparatus from `grip` to `landed`, and a standing end. `bar-stay-hanging` leaves the exit out and checks that both hands still grip and the body hangs at the end of the film. Whether the chin passes the bar is not asked.

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is the same hung set as the pull-up with an overhand grip. Its key raises both thighs level and bends the knees, with the elbows straight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The level thighs are a constant 90 degrees of the hips, which is the exercise's own form, and the bend of the knees is a parameter. Nothing is solved here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-hanging-knee-raise` checks the order of two raises and lowerings, a hip flexion of 90 degrees at each `raised` within the refinement tolerance on the left thigh, and a standing end.

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.dip

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The set bears on a palm at each bar's site in place of a grip. Its keys lower to square elbows with a pitched trunk and press up to straight arms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The square elbow is a constant of the exercise and the pitch is authored. The two bars are sites the author names, read as they stand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-dip` checks the order from `grip` and `support` through two dips to `stood`, both hands bearing on the apparatus from `support` to `landed`, and a standing end. The depth of the elbows is not measured.

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.supportedKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It combines the borne hands of the dip with the raised-knee key of the hanging raise, in the same cycle between two stations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Level thighs and straight elbows are constants of the exercise, and the knees' bend, the count and the seconds are the author's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `bar-supported-knee-raise` checks the order of two raises and lowerings between `support` and `landed`, both hands bearing throughout and a standing end. The height of the knees is not measured there.
