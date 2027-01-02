# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`give` delegates to `shown` in `AutoMovieMotionSign.ts` with a single-sign list. `posed` accepts either caller-authored `ISign` data or a named recipe from `SIGNS` in `src/internal/sign/SIGNS.ts`, whose placements are dimensionless arm shares (`limbsOf(body).arm`) and dimensionless joint-angle finger/face poses applicable to any rigged person. `sharedMoment`, `sharedFrame`, `sharedNumber` and `sharedDirections` bind varying inputs once so mirrored hands and repeated visits read one draw. `shown` and `periodicHand` compose only public `AutoMovieMotionGesture.gesture`, `AutoMovieMotionPosture.show`, `AutoMovieMotionPosture.play`, `AutoMovieMotionReach.repeat`, `AutoMovieMotionPassage.repeat`, `AutoMovieMotionContact.rest`, `AutoMovieMotionAttention.eyes` and `AutoMovieMotionReach.bring` on one clock, with zero local arithmetic or physics simulation.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`phrase` passes the ordered authored `signs` to `shown` in `AutoMovieMotionSign.ts`, chaining each sign's `shown<n>` and `leaves<n>` moments on one clock and returning active hands home after the final sign when `back` is not `null`. Each entry accepts either caller-authored `ISign` data or a dimensionless arm-share/degree `SIGNS` recipe, shared once per draw via `posed`, and emits only public gesture, posture, reach, passage, contact and attention declarations with symbolic timing and zero local arithmetic or physics.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`point` composes one public `AutoMovieMotionGesture.gesture` from the caller's `toward`, `side`, `with`, `arrives`, `lasts`, `back`, `within`, optional `palmUp` and `stood`. The `with` discriminant (`index`, `palm`, `gun`, `thumb`) selects the corresponding dimensionless joint-angle finger shape via `POINTED[by]` and `grip.shape` in `src/internal/handling/grip.ts` and the pointing site (`Palm`, `ThumbTip`, `IndexTip`); return motion is omitted when `back` is `null` and upright palm alignment is emitted only for `"palm"`. No local arithmetic, target interpolation or physics occurs.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`size` composes one public `AutoMovieMotionGesture.gesture` with one or two strokes (`to` omitted when absent) and optional returns (`back === null` omits returns). Authored `place.up` and `place.ahead` are scaled symbolically by `limbsOf(body).armSpan` through `sized.of` and `sharedNumber`, `metres` is halved symbolically via `sum({ value: distance, factor: 0.5 })` inside `grip.placeFor`, and authored `fingers: grip.Shape` emits dimensionless joint-angle bends through `grip.shape` in `src/internal/handling/grip.ts`. No local arithmetic or physics occurs.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

