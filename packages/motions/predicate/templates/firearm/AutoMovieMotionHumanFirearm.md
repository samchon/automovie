# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.carried

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It commands no body. It returns the goal of `present` and `fire` as one reference: a frame at the eye of the shooting hand's side, aimed at the mark and kept upright, with the front sight ahead of it and the muzzle raised.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The two lengths are shares of the shooter's arm, and the rise is in degrees. The four ways in `CARRIAGES` are authored choices, and any other may be given. The eye, the mark and the turn toward it are read by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `firearm-present-aim`, `firearm-present-highReady` and `firearm-present-lowReady` check the direction of the bore for each way through the hold, and that the front sight of an aimed pistol is as high as the eye. The unit test checks that the left hand looks with the left eye. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.pickUp` by the pistol's `grip`, under another name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Prop, hand, lift, carried place and seconds pass through. Nothing is added but the grip's name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-draw` takes a pistol worn at the hip and checks it gripped at the end and at least the asked 0.15 m higher, less the film tolerance. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.putDown` with all its choices, under another name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holster's place, the setback and every duration are fields of the put-down and pass through untouched.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-holster` checks the grip at the start and none at the end, and that the pistol keeps its place at the right hip from the release to the end, while the hand goes away. Unproven: it is written, not run. Repair: run it when the engine is finished.

- satisfied: false

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An arm reach brings the held front sight to the goal frame and holds it there, beside a prepared carry of the pistol. The other arm is left free.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The goal is a frame of the author, such as one of `carried`, with the raise and the hold. The hand is the one holding the gun unless it is named.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Three cases, `firearm-present-aim`, `firearm-present-highReady` and `firearm-present-lowReady`, check `presented` before the end, the grip then, and the direction of the bore within half a degree through the hold. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One arm reach holds the sights through the lock time, rises to the recoil frame and returns, while a `Hand.driveHeld` of the index finger pulls the trigger until `break` and lets it out after `risen`. A shot leaves the muzzle at `launch` by a `Custody.loose`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Press, lock time, speed and trigger are given, and a gun without a shot breaks and launches at one instant. Broken: the way of the kick is written as the frame `recoil` and the seconds `rise`, which stand for what the impulse of the shot does to the hand and the arm. Repair: the shot gives its impulse to the held pistol, which the engine cannot take yet; the place is marked in `IFire.recoil`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-fire` checks that the finger lies on the trigger and draws it 12 mm by `break` while the bore keeps to the mark, that the muzzle is thrown up by `risen`, and that the bore is back at the end. The case `firearm-fire-round` also checks `break`, `launch` and `risen` in order and a bullet that flies toward the mark at its stated speed. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One flat-handed arm reach per side puts the palm on the back of the head, or the hand at a stated place, and keeps it there, with no command of the legs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raise, hold and the place are given, `HANDS_UP` being an authored one. Without a place the palms lie on the back of the head, each `apart` hand breadths out to its own side, 0.5 when it is not written.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `firearm-surrender` checks both hands in contact from `surrendered` to the end. The case `firearm-surrender-hands-up` checks both palms facing ahead and above the mouth through the hold. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
