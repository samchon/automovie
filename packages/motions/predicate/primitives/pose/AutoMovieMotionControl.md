# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares one scoped group publishing `begin` and `end` instants and a coordinate run: two keys at a constant rate, or four keys starting and ending at rest when the author states `ramp` (`src/internal/control/turnControl.ts:23-86`). `from`, `to`, `duration`, `ramp` and a `start` in seconds are `IAutoMovieStagingNumber`, and `start` may instead be an instant reference (`AutoMovieMotionControl.ts:34-56`). A start that is neither a literal nor a moment is bounded from a scoped `origin` instant at second 0 (`turnControl.ts:27-40`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The builder computes no number and inspects no body. The form of `start` and an absent `ramp` only select which nodes are declared. The secant rate, the join length and the two inner key values are stated as `sum` and `least` nodes over the authored `from`, `to`, `duration` and `ramp`, which the staging reader evaluates (`src/internal/control/turnControl.ts:47-69`, `src/internal/statement/sum.ts:3-19`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionControl.test.ts` plays turns through the public SDK, follows the signed secant in both directions, reads the rates at rest, at the joins and at a reversal, checks untouched sibling controls and relative starts from another scope, and verifies rejection of zero duration and missing body or control roles. It plays a ramp capped by a short duration, reads the speed jump reported for an unramped reversal, and reads the finding for a value beyond the range beside the stop the control reaches. "a manner varies a short straight turn by level %i across its full duration" draws `from`, `to` and `duration` from a table at two stated levels. "a seeded start and duration move the named turn and wheel release together" runs `checkVaried`: one seed repeats, another differs, the act beside it outside `of` keeps the stated mean, and the half turn and release hold each time.

- satisfied: true

# src/primitives/pose/AutoMovieMotionControl.ts#AutoMovieMotionControl.attach

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Declares a serializable half-open `[from, to)` port-to-port attachment interval between two staged bodies (`AutoMovieMotionControl.ts:72-95`, `src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Passes authored endpoints, instants, and optional location directly into one `IAutoMoviePartAttachment` record without calculation (`src/internal/control/attachPart.ts:11-21`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`src/executable/cases/staged/composedPanel.test.ts:529-839` plays `attach` through `compiler.parts.scene`: the hub supports the tyre until `to` or, with `to: null`, to the end, the release follows a turn whose duration a table varies, and position, orientation and angular velocity agree on both sides of a release. A missing support port is a missing part: `parts.scene` answers no play and a finding that names it. The same test gives the attachment to `parts.scene` under a seeded manner: one seed repeats the release, another moves it, under both directions of gravity, and a second turn outside `of` keeps its three stated angles under both table levels and every seed. It also attaches a fixed tyre, which cannot be kept, and reads `success: false` with a `missed` finding and no play. The same failed answer carries the compiled motion: the finding names its relation and the stated `location`, the support stands at 0.03 m and the base 20 mm above it through the attachment interval, and the relation is gone from the right of `to`. A missing port answers no motion.

- satisfied: true
