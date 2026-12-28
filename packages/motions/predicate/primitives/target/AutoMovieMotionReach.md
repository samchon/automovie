# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one goal of an end on a target frame, with the arrival, the stay, the bearing of the body, the approach, the moving coordinates and the rank as author inputs (`AutoMovieMotionReach.ts:91-104`, `408-428`). Unstated turns stay open and the choice of moving joints is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder maps `stays: undefined` to 0 as the documented meaning "only comes there" (`AutoMovieMotionReach.ts:93`) and assembles moments. It solves, searches and measures nothing. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts` and `AutoMovieMotionReach.bodies.test.ts` play `bring` through the public SDK covering arrival, stay, following, cancellation, several bodies, a missed root wish, `by`, `rank` precedence, and `approach`. `AutoMovieMotionReach.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.through

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the targets in order, each with its arrival and pose, and leaves the way, the overlaps and the joint turns to the compiler (`AutoMovieMotionReach.ts:138-163`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each target emits its moment and goal directly, with index 0 beginning at `begin` and later targets taking their authored `approach.from` (`AutoMovieMotionReach.ts:137-156`). No value is computed or searched from the body or the way. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts` plays `through` through the public SDK covering multi-target pass-through, `approach`, `hold`, `by`, `rank`, per-place stance pose, and an unreachable target reporting a finding. `AutoMovieMotionReach.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States places and touches by shares of a pass, with the period and the count as author inputs, inside one declared cycle (`AutoMovieMotionReach.ts:250-282`). The ways between the places are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares become cycle instants and `later: -1` names the start of the act in the first pass (`AutoMovieMotionReach.ts:250-260`). Nothing is solved or retimed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts` plays `repeat` through the public SDK covering cyclic places and touches across passes, `approach`, `hold`, `by`, `rank`, and an unreachable place reporting a finding. `AutoMovieMotionReach.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.look

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the pointing frame and axis, the target, the allowed miss, the times, the approach, the moving coordinates and the rank (`AutoMovieMotionReach.ts:326-359`). The turning of the body is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angle limit is the declared `within` on a measure goal (`AutoMovieMotionReach.ts:326-359`). The builder computes no direction. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts` plays `look` through the public SDK covering moving target tracking, `within`, `lasts`, `rank` precedence, `approach`, and `by` joint restriction. `AutoMovieMotionReach.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.apart

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States two body sets, the margin, which side yields and how long, and leaves the ways around to the compiler (`AutoMovieMotionReach.ts:388-406`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One `meeting` of law `clear` with the authored values; no distance is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionReach.test.ts` plays `apart` through the public SDK covering yielding on both `yields: "a"` and `yields: "b"`, finite and open durations, and an unkeepable margin between fixed bodies reporting a finding. `AutoMovieMotionReach.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
