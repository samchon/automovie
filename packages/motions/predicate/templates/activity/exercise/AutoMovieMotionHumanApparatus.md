# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.support` bears the body on two hands or two feet of one piece of apparatus, from `supported` to `held`, or from the entry for somebody who already hangs. A row of `APPARATUS`, or one of the author's own, names the bearing parts and whether they grip, and the way out and the end follow from that.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Both contacts are targets of the author, and the optional posture is a preference the author gives. The function maps names to declared options and passes two durations through.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Here `apparatus-hold-bar`, `apparatus-ring-hang` and `apparatus-dead-hang` check the order and the two seconds of the hold, the contact of both hands and a hanging end. No case holds a pommel, stands on a beam or states a thing of the author's own.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.swing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It wraps one `Base.swing` on the entered grips in a play that a next act may cut at its end while the grips stay.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author gives the angle of the entry and the seconds shown. The period and the crossings of the bottom come from the compiler's pendulum.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The `apparatus-swing-*` cases play different amplitudes and check that `bottom1` comes before `bottom2` with time between them, both hands on the bar and a hanging end. They do not compare the periods.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A single `Flight.bounce` is the whole base. The template names the bout, opens a stand or a next bout at `relax` and keeps the standing foot through that cut.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bed's spring, the apex, the number of flights and the whole length are parameters. The build-up and the landing are left to the flight law.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this function. A case has to count the flights, ask for growing apexes up to the stated one, feet off the bed in between and a stand on the bed at `relax`.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeSwing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It joins three operations: `Base.swing` from two entered grips until they let go, `Flight.arc` launched with the carried velocity, and `Flight.land` on both feet.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The second of release and the end are authored. The flight is as long as its own operation says, and its launch is declared as carried, so no speed or place is worked out here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this function. A case has to ask for both hands on the rope until `release`, no jump of the body's velocity there, the feet on the landing frame at `land` and a stand at `relax`.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.ropeTraverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.climb` with a route of hands carries the hanging body over the named holds, and a last phase keeps the final grip for a next traverse.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, order and seconds are the author's. The share of the time that each transfer takes is found by the climb.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this function. A case has to ask for the holds taken in the given order, at least one grip at every instant and a hanging end with the last hand on the last hold.

# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Here `Base.prepareRopeTraverse` returns a clock and one climb for the hands and the hooked feet. The template binds the two as they come.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The author gives the rope, the signed metres and whether the body already hangs. The holds along the rope and their times stay in the prepared operation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays this function. A case has to ask for three of the four contacts at every moment of the crossing, the stated travel along the bar, and all four contacts at the end.
