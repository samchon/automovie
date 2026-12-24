# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.shouldered

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It commands no body. It returns the goal of every rifle act as one reference: a frame at the butt's place on the shoulder of the firing hand, aimed at the mark and kept upright, with the muzzle raised.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place is in shares of the shooter's arm and the rise in degrees, authored choices in `SHOULDERS`; the shoulder and the turn toward the mark are read by the compiler. Broken: `ahead` is a distance that stands for the butt touching the shoulder, so on a thick or a thin chest the butt enters the skin or stays off it. Repair: a contact of the butt with the skin of the holder that leaves its direction to the aim, which the engine lacks; the place is marked in `IShoulder.ahead`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `rifle-make-ready`, `rifle-present`, `rifle-present-left` and `rifle-fire` check the butt at the shoulder joint or below it, and the bore on the mark or raised above it, for either hand. `rifle-present-butt` checks that the end of the stock does not go into the chest, the shoulder or the upper arm. That it touches the skin is not asked. Unproven: the touch, and the cases, which are written, not run. Repair: ask for the contact once the butt is held by one, as the `@todo` of `IShoulder.ahead` says, and run all when the engine is finished.

- satisfied: false

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A trunk turn, a reach of the held butt to its frame, a carry by the shooting hand and the other hand's grip on the fore end. The private `wield` states these four for every act of the drill.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Butt frame, trunk turn, raise and hold are given. The turn is stated for the shoulder of the supporting hand, so it goes the other way for the other hand. The site `foreEnd` is used when the author names none.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-make-ready` checks both hands on the rifle at `ready`, and through the hold a butt at least 1.15 breadths of the hand below the shoulder joint and a muzzle raised by the stated angle. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The raise of `makeReady` with another goal frame and another name for its instant.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What is a presented rifle and what is a ready one is the author's frame. The template holds no shoulder place of its own.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `rifle-present` and `rifle-present-left` check both hands gripping the rifle at `presented`, the supporting one with its grip on the fore end site, and through the hold the butt within 1.1 breadths of the hand of the shoulder joint, the bore on the mark and the supporting shoulder ahead. `rifle-present-butt` checks the same and a stock that does not enter the body. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The two-handed hold takes three reach stages, aim, recoil and return, a `Hand.driveHeld` of the index finger on the trigger and a `Custody.loose` at `launch`. A chance of failure swaps the whole act for the misfire.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Frames, seconds, lock time, speed and trigger are given, and so is the chance; whether it comes up is the compiler's draw. Broken: the way of the kick is written as the frame `recoil` and the seconds `rise`, which stand for what the impulse of the shot does to the shoulder and the hands. Repair: the shot gives its impulse to the held rifle, which the engine cannot take yet; the place is marked in `IDischarge.recoil`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-fire` checks `presented` before `break`, both hands on the rifle at `risen`, a finger that draws the trigger while the bore keeps to the mark, a muzzle thrown up and a butt driven back by `risen`, and the bore on the mark at the end. The case `rifle-fire-round` adds a ball that leaves at `launch` toward the mark at its stated speed. The case `rifle-volley` gives two soldiers one draw and expects a misfire of one, whose muzzle sinks, and a shot of the other, whose muzzle rises. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The same two-handed hold with a flinch frame between two aims, the same pull of the trigger, and nothing loosed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The flinch frame, the press, the recovery, the hold and the trigger are given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-misfire` checks `presented` before `misfire`, both hands on the rifle and the trigger drawn at `misfire`, a muzzle that has sunk then, and the bore on the mark at the end. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.prepareVolleyTrack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It commands no body. It returns two cue tracks, the drum's beats and the officer's orders, and one drawn chance to hand to each soldier's `fireRifle`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Tempo, beats, orders and soldiers pass through. No misfire is asked for when no count is written, and `line-volley` is the seed when none is; beat times and the draw are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `rifle-volley` checks the two soldiers' acts after the words at 4 and 6 seconds, one misfiring and one firing. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false
