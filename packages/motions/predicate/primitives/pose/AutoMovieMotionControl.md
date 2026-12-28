# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares one scoped group publishing `begin` and `end` instants and a four-key coordinate run that starts and ends at rest (`src/internal/control/turnControl.ts:21-70`). The join at each end is `min(0.1 s, duration / 4)`, where 0.1 s is the time one reference panel takes to reach its speed limit (`turnControl.ts:39-43`). The author cannot choose it, although the principle requires a value found on one body to be an input and never a default. `from`, `to` and `duration` are also typed `number` rather than `IAutoMovieStagingNumber` or `AutoMovieMotionWhen` (`AutoMovieMotionControl.ts:33-47`).

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder computes no number and inspects no body. The secant rate, the join length and the two inner key values are stated as `sum` and `least` nodes over the authored `from`, `to` and `duration`, which the staging reader evaluates (`src/internal/control/turnControl.ts:43-61`, `src/internal/statement/sum.ts:3-19`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionControl.test.ts` plays turns through the public SDK, follows the signed secant in both directions, reads the rates at rest, at the joins and at a reversal, checks untouched sibling controls and relative starts from another scope, and verifies rejection of zero duration and missing body or control roles. All three rejections are compile failures. No case asks for a value beyond the range of the control and observes the finding beside the nearest motion, no case plays `turn` under a manner, and every observed turn lasts at least 0.4 s, so the quarter-duration join of a shorter turn is unobserved.

- satisfied: false

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares a serializable half-open `[from, to)` port-to-port attachment interval between two staged bodies (`AutoMovieMotionControl.ts:64-87`, `src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes authored endpoints, instants, and optional location directly into one `IAutoMoviePartAttachment` record without calculation (`src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`src/executable/cases/staged/composedPanel.test.ts:637-673` plays `attach` through `compiler.parts.scene`: the hub supports the tyre until `to`, nothing supports it afterwards, and its position, orientation and angular velocity agree on both sides of the release. `AutoMovieMotionControl.test.ts` checks JSON round-trip serializability and the open-ended (`to: null`) declaration; its hub-and-wheel play builds its own `relation` from `attached.during` and does not give the attachment to the compiler. No case plays `to: null`, asks for an impossible attachment such as a missing port and reads the finding, or plays one under a manner.

- satisfied: false
