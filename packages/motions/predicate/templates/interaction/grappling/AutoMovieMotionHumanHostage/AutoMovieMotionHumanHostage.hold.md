# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHold` helper only emits literal target sites, a quarter-turn offset quaternion from constants, phase durations and `Custody.prepareCarry`/`Step.locomote` declarations; no contact or path is computed here, and the Motion compiler solves the hold and steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHostage.hold` keeps its promise: Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`. No dedicated valid SDK test in the checkout yet exercises this hostage act through the public SDK; its weapon and hold promises remain reported blockers.
