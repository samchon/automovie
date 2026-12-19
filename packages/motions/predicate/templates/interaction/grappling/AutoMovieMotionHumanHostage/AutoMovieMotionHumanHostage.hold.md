# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHold` helper only emits literal target sites, a quarter-turn offset quaternion from constants, phase durations and `Custody.prepareCarry`/`Step.locomote` declarations; no contact or path is computed here, and the Motion compiler solves the hold and steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.hold: Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`. The public SDK test `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.test.ts` ("hostage hold refuses a missing hostage partner") exercises `AutoMovieMotionHumanHostage.hold` directly and asserts that hostage hold refuses a missing hostage partner.
