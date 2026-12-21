# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.openPalmReturn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open palm reaching a target, holding and returning by the same way, with an optional partner clasp and pump; the Motion compiler fits the arm, palm and clasp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns only the `reachOpenPalmReturn` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two public SDK suites cover `AutoMovieMotionHumanReach.openPalmReturn`:

- The unit test `"both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` asserts `openPalmReturn` emits a `reachOpenPalmReturn` operation and admits it through `AutoMovieCompiler.motion.program`.
- The feature case `reach-open-palm-and-return` in `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` (run by `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts`) plays it on `m-average` after a stand and verifies the right palm travels at least `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` to `hold`, stays within `FILM_SITE` during the hold, returns within 1 cm of entry by film end, and keeps all motion bounds.
