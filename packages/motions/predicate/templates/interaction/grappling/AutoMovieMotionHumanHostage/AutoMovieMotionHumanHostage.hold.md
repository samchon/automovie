# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.hold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHold` helper only emits literal target sites, a quarter-turn offset quaternion from constants, phase durations and `Custody.prepareCarry`/`Step.locomote` declarations; no contact or path is computed here, and the Motion compiler solves the hold and steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.hold: Motion template. It composes live-tracking reach goals for the hostage's forearm and optional weapon, optional backpedal locomotion between `held` and `loosed`, and a custody carry effect; `src/internal/hostage/playHostageHold.ts#playHostageHold` builds the phases and layers through `performLayered`. The feature case `grappling-hostage-hold` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m behind `b`, both facing the same way, and plays `hold` of partner `b` under anchor `hostageHold` while `b` plays `held` of that anchor. It requires `a`'s `held` to come no later than `a`'s `loosed`, and `b`'s `held` and `loosed` each to fall on `a`'s second within the film's refinement tolerance. It does not read the forearm grip or the backpedal. The case `grappling-hostage-hold-without-hostage` casts `a` alone and plays `hold` of partner `c`, and requires the compiler to refuse it on `partner`, naming `c`.
