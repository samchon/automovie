# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes both hands' `Grip.on` closures on the armed wrist and the forearm or handgun slide, a timed approach to the wrist, and a `Custody.transfer` effect at `taken`; `src/internal/hostage/playDisarm.ts#playDisarm` builds the layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playDisarm` helper only maps the chosen hand, armed side, grip timing and lever second into literal target and grip-drive declarations, calling `actWithHand`/`timeWithHand`; the Motion compiler solves the reach, grips, transfer and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.disarm: Motion template. It composes both hands' `Grip.on` closures on the armed wrist and the forearm or handgun slide, a timed approach to the wrist, and a `Custody.transfer` effect at `taken`; `src/internal/hostage/playDisarm.ts#playDisarm` builds the layers through `performLayered`. The feature case `grappling-hostage-disarm` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m before `b`, face to face, with a folding knife held at its `grip` site in `b`'s right hand, and plays `disarm` of the knife under anchor `disarm` while `b` plays `yieldWeapon` of that anchor. It requires `a`'s `gripped` to come no later than `a`'s `taken`, `a`'s right hand to hold the knife in an open grip contact at the end of the film, and `b`'s right hand no longer to hold it then. The case `grappling-hostage-disarm-unstaged-knife` plays the same disarm with no knife staged and requires the compiler to refuse it on `prop`, naming `knife`.
