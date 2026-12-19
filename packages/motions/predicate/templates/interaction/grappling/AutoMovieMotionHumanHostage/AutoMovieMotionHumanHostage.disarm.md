# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes both hands' `Grip.on` closures on the armed wrist and the forearm or handgun slide, a timed approach to the wrist, and a `Custody.transfer` effect at `taken`; `src/internal/hostage/playDisarm.ts#playDisarm` builds the layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playDisarm` helper only maps the chosen hand, armed side, grip timing and lever second into literal target and grip-drive declarations, calling `actWithHand`/`timeWithHand`; the Motion compiler solves the reach, grips, transfer and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.disarm: Motion template. It composes both hands' `Grip.on` closures on the armed wrist and the forearm or handgun slide, a timed approach to the wrist, and a `Custody.transfer` effect at `taken`; `src/internal/hostage/playDisarm.ts#playDisarm` builds the layers through `performLayered`. The public SDK test `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.test.ts` ("hostage disarm refuses an unstaged weapon and armed partner") exercises `AutoMovieMotionHumanHostage.disarm` directly and asserts that hostage disarm refuses an unstaged weapon and armed partner.
