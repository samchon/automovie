# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes waiting-until phases against the defender's `gripped` and `taken` events, a held-prop `Custody.prepareCarry`, a literal lower-arm twist `Pose.add` and a `Hand.shape` opening; `src/internal/hostage/playYieldWeapon.ts#playYieldWeapon` builds the layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playYieldWeapon` helper uses authored event references, a literal 70-degree twist angle and a relaxed hand shape declaration; it computes no forearm pose or release time, leaving those to the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.yieldWeapon: Motion template. It composes waiting-until phases against the defender's `gripped` and `taken` events, a held-prop `Custody.prepareCarry`, a literal lower-arm twist `Pose.add` and a `Hand.shape` opening; `src/internal/hostage/playYieldWeapon.ts#playYieldWeapon` builds the layers through `performLayered`. The public SDK test `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.test.ts` ("hostage yieldWeapon refuses an unknown disarm anchor") exercises `AutoMovieMotionHumanHostage.yieldWeapon` directly and asserts that hostage yieldWeapon refuses an unknown disarm anchor.
