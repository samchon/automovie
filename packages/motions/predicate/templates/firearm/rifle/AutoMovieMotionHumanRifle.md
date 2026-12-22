# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A trunk turn, a reach of the held butt to its frame, a carry by the shooting hand and the other hand's grip on the fore end. The private `wield` states these four for every act of the drill.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Butt frame, trunk turn, raise and hold are given. The site `foreEnd` is used when the author names none.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-make-ready` checks the left hand on the rifle at `ready`. The butt's place is not asked.

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The raise of `makeReady` with another goal frame and another name for its instant.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is a presented rifle and what is a ready one is the author's frame. The template holds no shoulder place of its own.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-present` checks the left hand gripping the rifle at `presented`, with its grip on the fore end site.

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two-handed hold takes three reach stages, aim, recoil and return, and a `Custody.loose` at `launch`. A chance of failure swaps the whole act for the misfire.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Frames, seconds, lock time and speed are given, and so is the chance. Whether it comes up is the compiler's draw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-fire` checks `presented` before `break` and the left grip at `risen`. The case `rifle-volley` gives two soldiers one draw and expects a misfire of one and a break of the other.

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same two-handed hold with a flinch frame between two aims, and nothing loosed.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The flinch frame, the press, the recovery and the hold are given.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-misfire` checks `presented` before `misfire` and the left grip at `misfire`.

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It commands no body. It returns two cue tracks, the drum's beats and the officer's orders, and one drawn chance to hand to each soldier's `fireRifle`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Tempo, beats, orders and soldiers pass through. No misfire is asked for when no count is written, and `line-volley` is the seed when none is; beat times and the draw are the compiler's.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-volley` checks the two soldiers' acts after the words at 4 and 6 seconds, one misfiring and one firing.
