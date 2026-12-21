# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only wraps the caller's props as `reachArm`; no pose, inverse kinematics, path or reach test is stored in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.arm moves an arm through its stages, recruits only the recourse it is allowed, and refuses a stage list or a goal it cannot keep. Two public SDK suites exercise it:

- The passing unit test `"arm lays the palm on its world target through the hold and returns to entry on both bodies"` in `packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.test.ts` plays `AutoMovieMotionHumanReach.arm` on `m-average` and `f-small`, verifying the right palm meets `RIGHT_POINT` throughout `hold`..`back` and the right hand returns within `AutoMovieGeometryFilmToleranceOperations.FILM_SITE` of entry by film end.
- The feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` plays the `reach-arm-*` cases of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` on `m-average` after a stand, covering world and frozen shoulder-offset goals, hang-place stability within `AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT`, exact touch and fixed contacts within `AutoMovieGeometryFilmToleranceOperations.FILM_SITE`, continuous strokes, body lean and crouch recourse, and refusals for unreachable targets, live shoulder offsets, invalid stage ordering, and props held by the other hand.
