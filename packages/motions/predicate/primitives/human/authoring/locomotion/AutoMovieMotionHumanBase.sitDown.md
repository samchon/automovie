# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.sitDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down from standing onto a seat as a support part with foot, pelvis and optional crossed-foot contacts, trunk and seated posture keys and an ending seated state for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author names the seat, the contact instants, the optional seated posture and a foot target for a crossing. A forward cue requests the trunk pitch cited in sitDown. The compiler resolves the contacts and the resulting posture.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.sitDown` via `prepareSeating` and admits it through `AutoMovieCompiler.motion.program`. Played seated entry is exercised in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts`.
