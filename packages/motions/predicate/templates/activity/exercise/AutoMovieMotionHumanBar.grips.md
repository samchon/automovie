# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.grips

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Place paired left and right offset frames along an overhead bar site for either overhand or underhand grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Return pure offset targets using half-width lateral separation (`±0.3 m` overhand, `±0.2 m` underhand) and exact unit rotations so `barGrips`'s half-turn about local `+Z` opposes the palm normal (`+Z` forward overhand, `-Z` backward underhand) while pointing the thumb inward for overhand and outward for underhand with fingers upward.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.test.ts` ("pullUp places overhead grips at ±half-width, uses abduction 180 for straight overhead arms, releases hands at landed and forwards explicit shoulder elevation only when authored") asserts `AutoMovieMotionHumanBar.grips` hand placements alongside `pullUp` program admission on HEAD and passes. Full playback verification via `src/executable/cases/feature/apparatusFeatures.ts` remains pending.
