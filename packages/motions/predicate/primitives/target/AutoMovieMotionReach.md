# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`bring` emits one public frame goal through `wished` at the authored `arrives` and finite `stays` (`goalInterval` with the coincident-end rule; `null` stays open) plus stance statements through `borne` and `stood` from `leading`. `end` is named after arrival or omitted when open; `approach`, `hold`, `by`, `rank`, `tolerance` and target frame pass unchanged. It declares a wish rather than a hold and computes no contact, force or balance. The compiler reads the group through `readStaging` and Kinematics resolves the wish in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.keep

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that a frame stays at a place for a time, such as the hips of a swimmer who treads water. The author gives the frame, the frame it is stated in, the axes that count, the spread and the duration.

`settled` turns that into one public frame goal named `stays`. An axis or a turn that the placing leaves out is stated as open, and the spread is copied as the tolerance. The goal has no approach, because the frame shall be there from the begin on. If it is elsewhere at the begin, the compiler reports the miss and nothing here leads it back.

The window runs from `begin` to `end`. `goalInterval` adds the public rule that the wish holds at one moment if both ends coincide, so a duration of 0 does not lose it. With `null` the window stays open.

It was added because `AutoMovieMotionAquatic.treadWater` could only write this goal itself.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.through

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an end that passes several targets in order without having to stop. Each target has a goal at its own instant `arrival0`, `arrival1` and so on, which counts from the one before, and `end` is at the last. The stance at each target is stated with bases and wishes at the same instant.

Only the first target sets out from `begin`. If the stance places the body too, a deferred start of the approach is named once by `sharedMoment` for the end and for the body.

The order of the targets is that of the author. No distance is compared, and no speed at a target is stated.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an end that visits places and touches in every pass, such as a hand that taps or strokes. One public `cycle` holds a frame goal for each place and a relation for each touch. Shares, their optional total, the period and the number of passes are authored.

The time at which the end sets out for a place is an instant of the member, named `placeSets` with the index. The author gives this share, so nothing searches for the preceding departure. A null share states no start.

`touchesOf` treats touches the same way. A numeric boundary becomes a `between` reference with its total, an authored instant passes through, and only the end of a touch may lie in a later pass. Deferred shares are named by place and field and drawn once per pass.

`Juggling`, `ToolUse`, `Touch`, `Social`, `Sign` and `Face` repeat with it.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.look

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a frame whose axis points toward a target, such as eyes, a head, a lamp or a barrel. The author names the frame, the axis, the target and the largest angle by which it may miss. The compiler turns the body until the declared angle is small enough.

The wish is a public measure of type `angle` between the axis of the frame and the same axis of an `aimed` frame that looks from it to the target. The bounds are 0 and `within`. The direction to the target therefore exists only as a reference, and the function computes neither a vector nor an angle. `sharedFrame` names the frame once because three places refer to it.

The times are those of `bring`, with an explicit stay. `approach`, `by` and `rank` are copied. `Attention`, `Gesture`, `Striking`, `Shooting`, `Face`, `VehicleCabin` and `Social` aim with it.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.apart

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that two sets of bodies keep a distance for a time. The author names both sets, the margin, which side yields and the duration. They become one public `meeting` with a law of type `clear`. The function never reads a distance, and it moves neither side.

`yields` is left out where the author does not state it, so the meaning of the public law applies. A margin that cannot be kept stays declared for the compiler to judge.

- satisfied: true

