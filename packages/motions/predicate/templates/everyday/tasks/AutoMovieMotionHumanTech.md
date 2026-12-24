# src/templates/everyday/tasks/AutoMovieMotionHumanTech.ts#AutoMovieMotionHumanTech.phoneCallToEar

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The phone is the effector of a `Reach.arm` whose goals are the display before the eyes and the earpiece at the ear. The taps of the thumb are one `Hand.sequence`, the nods a repeated `Pose.add`, and the eyes on the display `Look.at`. A cradle gives the phone to the ear by `Custody.place` and takes it back by `Grip.on`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Where the display is read, where the phone points from the ear and how long each stretch lasts are the author's. The middle of a cradle is a split of its seconds that the clock works out, so no time is computed here. What the shoulder and the head do to press the phone is stated by the author in degrees, although it follows from the thickness of the phone and the distance of ear and shoulder. Repair: when the engine holds an object between two parts of one body, `ICradle.press` states that and no angle, as its `@todo` says.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `tech-phone-call` asks for the earpiece at the right ear through the call, for a microphone ahead of it and under it, for the thumb near its key at both taps and for a head that cants and nods. `tech-phone-call-walking` asks for the same earpiece while the body goes at least 1.5 m on. `tech-phone-cradle` asks for the phone at the ear without the right hand in the middle of the cradle, and for that hand on it before and after. That the shoulder touches the phone is not judged, only that it rises.

Unproven: the cases are written, not run. Repair: judge the shoulder on the phone once the engine presses it there, and run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanTech.ts#AutoMovieMotionHumanTech.earbudsAndHeadphones

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Each bud is one `Grip.on` that ends in a wear or a mount target, and the lid of the case is `Mechanism.drive` under a thumb held on it by `Hand.sequence`. Headphones are one `Grip.on` that carries them, a second one that goes along with the other cup, and `Mechanism.drive` of the band.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frames of the band on its way over the head are given in order. The twist of a bud is the difference between two directions that the author states, before the ear and in it. The sites and the slider of the headphones are the exported `HEADPHONES` when the author states no other pair.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `tech-earbuds-on` and `tech-earbuds-off` ask for a lid that opens under the left thumb and shuts, and for each bud in its ear or back at its pocket. Their buds stand in a case that a hand holds, which the engine refused when these cases were written. `tech-headphones-on`, `tech-headphones-around-neck` and `tech-headphones-off` ask for both hands on the cups and for ear seats that end at the ears, at least 8 cm from them, or at least 40 cm lower. `tech-headphones-one-ear` states the sites of its pair and asks for a right cup that goes back at least 2 cm while the left hand stays away. How far the band is drawn out is not judged.

Unproven: the cases are written, not run. Repair: judge the gap between the cups on their way, and run them when the engine is finished.

- satisfied: false
