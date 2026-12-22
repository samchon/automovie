# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.pickUp` by the pistol's `grip`, under another name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Prop, hand, lift and seconds pass through. Nothing is added but the grip's name.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-draw` checks the pistol gripped at the end and at least the asked 0.15 m higher, less the film tolerance.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.putDown` with all its choices, under another name.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holster's place, the setback and every duration are fields of the put-down and pass through untouched.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-holster` checks the grip at the start and none at the end. That the pistol sits in the holster is not asked.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An arm reach brings the held front sight to the goal frame and holds it there, beside a prepared carry of the pistol. The other arm is left free.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Aim, high ready and low ready are frames the author gives, with the raise and the hold. The hand is the one holding the gun unless it is named.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three cases, `firearm-present-aim`, `firearm-present-highReady` and `firearm-present-lowReady`, check `presented` before the end and the grip then. The line of the sights is not asked.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach holds the sights through the lock time, rises to the recoil frame and returns. A shot leaves the muzzle at `launch` by a `Custody.loose`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Press, rise, recovery, recoil frame, lock time and speed are given. A gun without a shot has no lock time, so its break and launch are one instant.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-fire` checks `break` before `risen` and the grip at `risen`. It fires no projectile.

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One flat-handed arm reach per side puts the palm on the back of the head and keeps it there, with no command of the legs.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raise and hold are given. The palm's place stands in the template: the back of the head, half way out to its own side.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-surrender` checks both hands in contact from `surrendered` to the end.
