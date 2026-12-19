# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.opponent

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a surfacePatch frame target for a virtual opponent at the given height line and range; the compiler places it relative to the performer.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal surfacePatch target with a none-face descriptor and zero offset from optional props, without pose or body reads.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.opponent places a virtual opponent for a blow thrown at nobody. The public SDK test "opponent places a blow at nobody on its stated line, so a high line is struck above the middle one, for any body", in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts`, plays `AutoMovieMotionHumanWeapon.strike` with the right arm, the outcome `extend`, and the opponent as the target. The clock has a 0.3 s drive and `impact` held for 0.4 s. The test plays one opponent on the `high` line and one with no line, which is the middle line. It requires the right hand joint at `impact` to stand higher for the high line than for the middle one, on `m-average` and on `f-small`.

The test fails at HEAD. Every strike is refused with `groups[0][0]: the compiler has no service for "strike" yet` (#5396).

The test does not measure the opponent's range, or a `low` line.
