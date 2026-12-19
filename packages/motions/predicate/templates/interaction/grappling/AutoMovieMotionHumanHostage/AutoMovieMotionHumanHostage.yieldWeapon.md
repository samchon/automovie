# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes waiting-until phases against the defender's `gripped` and `taken` events, a held-prop `Custody.prepareCarry`, a literal lower-arm twist `Pose.add` and a `Hand.shape` opening; `src/internal/hostage/playYieldWeapon.ts#playYieldWeapon` builds the layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playYieldWeapon` helper uses authored event references, a literal 70-degree twist angle and a relaxed hand shape declaration; it computes no forearm pose or release time, leaving those to the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.yieldWeapon: Motion template. It composes waiting-until phases against the defender's `gripped` and `taken` events, a held-prop `Custody.prepareCarry`, a literal lower-arm twist `Pose.add` and a `Hand.shape` opening; `src/internal/hostage/playYieldWeapon.ts#playYieldWeapon` builds the layers through `performLayered`. The feature case `grappling-hostage-disarm` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m before `b`, face to face, with a folding knife held at its `grip` site in `b`'s right hand; `a` plays `disarm` of the knife under anchor `disarm` and `b` plays `yieldWeapon` of that anchor. It requires `b`'s `gripped` to come no later than `b`'s `released`, and `b`'s right hand no longer to hold the knife at the end of the film while `a`'s right hand does. The case `grappling-hostage-yield-without-disarm` stages the same knife in `b`'s hand while `a` only stands, plays `yieldWeapon` of anchor `disarm`, and requires the compiler to refuse it on `of`, naming `disarm`.
