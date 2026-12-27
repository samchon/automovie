# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares one scoped group publishing `begin` and `end` instants and a keyed coordinate run from `from` to `to` over `duration` (`AutoMovieMotionControl.ts:52-54`, `src/internal/control/turnControl.ts:15-48`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes authored ids, body, control, degrees, start reference or second, and duration directly into declaration nodes without arithmetic, rewriting, or body inspection (`src/internal/control/turnControl.ts:15-48`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionControl.test.ts` plays sequenced turns across scopes through the public SDK, checks midpoint and endpoint values and untouched sibling controls, checks relative starts from another scope, and verifies rejection of zero duration and missing body or control roles.

- satisfied: true

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares a serializable half-open `[from, to)` port-to-port attachment interval between two staged bodies (`AutoMovieMotionControl.ts:76-78`, `src/internal/control/attachPart.ts:11-20`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes authored endpoints, instants, and optional location directly into one `IAutoMoviePartAttachment` record without calculation (`src/internal/control/attachPart.ts:11-20`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionControl.test.ts` checks JSON round-trip serializability, half-open bounded and open-ended (`to: null`) intervals, and plays a hub-and-wheel pair attached across `[spin/begin, spin/end)` and released under gravity with single ownership.

- satisfied: true
