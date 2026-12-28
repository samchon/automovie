# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares one scoped group publishing `begin` and `end` instants and a coordinate run: two keys at a constant rate, or four keys starting and ending at rest when the author states `ramp` (`src/internal/control/turnControl.ts:22-79`). `from`, `to`, `duration` and `ramp` are `IAutoMovieStagingNumber`, but a `start` given in seconds is still typed `number` rather than `AutoMovieMotionWhen` or `IAutoMovieStagingNumber` (`AutoMovieMotionControl.ts:40-41`), so a table or draw cannot vary it.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder computes no number and inspects no body. An absent `ramp` only selects the two-key form. The secant rate, the join length and the two inner key values are stated as `sum` and `least` nodes over the authored `from`, `to`, `duration` and `ramp`, which the staging reader evaluates (`src/internal/control/turnControl.ts:40-62`, `src/internal/statement/sum.ts:3-19`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionControl.test.ts` plays turns through the public SDK, follows the signed secant in both directions, reads the rates at rest, at the joins and at a reversal, checks untouched sibling controls and relative starts from another scope, and verifies rejection of zero duration and missing body or control roles. It plays a ramp capped by a short duration, reads the speed jump reported for an unramped reversal, and reads the finding for a value beyond the range beside the stop the control reaches. "a manner varies a short straight turn by level %i across its full duration" draws `from`, `to` and `duration` from a table at two stated levels. That manner has no seed, so no case shows one seed repeating and another differing, and none compares a statement outside `of`.

- satisfied: false

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares a serializable half-open `[from, to)` port-to-port attachment interval between two staged bodies (`AutoMovieMotionControl.ts:72-95`, `src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes authored endpoints, instants, and optional location directly into one `IAutoMoviePartAttachment` record without calculation (`src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`src/executable/cases/staged/composedPanel.test.ts:630-723` plays `attach` through `compiler.parts.scene`: the hub supports the tyre until `to` or, with `to: null`, to the end, the release follows a turn whose duration a table varies, and position, orientation and angular velocity agree on both sides of a release. A missing support port is refused with a finding that names it, and no nearest motion is played. The table is read at two stated levels without a seed, so no case shows one seed repeating and another differing, and none compares a statement outside `of`.

- satisfied: false
