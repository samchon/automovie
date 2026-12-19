# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.openPalmReturn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an open palm reaching a target, holding and returning by the same way, with an optional partner clasp and pump; the Motion compiler fits the arm, palm and clasp.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns only the `reachOpenPalmReturn` declaration built from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.openPalmReturn reaches an open palm out, holds it still on its target and returns it by the way it came. The case `reach-open-palm-and-return` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on the `m-average` body after a stand. The palm faces ahead with the fingers up. The case requires four things:

- the right palm travels at least `AutoMovieCoreFilmTolerance.SITE` to `hold`;
- the palm moves no more than `AutoMovieCoreFilmTolerance.SITE` from `hold` to the hold's end;
- the hand is back within 1 cm of where it started by the film's end;
- the play keeps the bounds every motion keeps.
