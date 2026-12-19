# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachArm` operation carrying the arm's stages, named instants, recourse and clearance for the Motion compiler to solve an arm path and refuse an unreachable goal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only wraps the caller's props as `reachArm`; no pose, inverse kinematics, path or reach test is stored in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.arm moves an arm through its stages, recruits only the recourse it is allowed, and refuses a stage list or a goal it cannot keep. The public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` plays the `reach-arm-*` cases of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` on the `m-average` body. Each case composes the operation after a stand through `AutoMovieMotionHumanChain`.

Played cases:

- `reach-arm-palm-on-point` lays the right palm within 1 cm of a point ahead of the shoulder at `hold` and returns the hand within 1 cm by the end.
- `reach-arm-frozen-shoulder-offset` leans the shoulder toward a point frozen from a shoulder offset, and the palm stays within `AutoMovieCoreFilmTolerance.SITE` while it holds.
- `reach-arm-hang-place` keeps the hips within `AutoMovieCoreFilmTolerance.REFINEMENT` when the goal is where the arm already hangs.
- `reach-arm-touch-is-exact` and `reach-arm-fixed-contact` meet the point within `AutoMovieCoreFilmTolerance.SITE`, a touching goal although its tolerance ball is wider.
- `reach-arm-stroke-joins-the-goals-at-its-ends` joins a goal, a stroke and the goal again without a jump.

Refused cases, each on the full operand address of the case's composition:

- a far point, a low point or a floor point without enough recourse, on `groups[1][0].props.stages[0].goal.target`;
- a live shoulder offset that no lean can close, on the same axis;
- a goal margin the hang place does not keep, on the same axis;
- a stroke past the arm without recourse, on `groups[1][0].props.stages[0].stroke.to.target`;
- a fixed contact at the act's own start, on `groups[1][0].props.stages`;
- stages that open away from the previous end, turn otherwise at a shared point, share an instant, overlap, are empty or are out of clock order, on `groups[1][0].props.stages`;
- a prop held by the other hand, on `groups[1][0].props.goal.effector.prop`.

Cases that recruit the body:

- `reach-arm-leans-to-a-far-point` lays the palm within 1 cm of a point past the arm. The shoulder comes at least `AutoMovieCoreFilmTolerance.SITE` toward it, and the hand is back within 1 cm by the end.
- `reach-arm-low-point-keeps-the-soles` lays the palm within 1 cm of a knee-height point. The hips move at least `AutoMovieCoreFilmTolerance.SITE`, and both soles stay within `AutoMovieCoreFilmTolerance.REFINEMENT` of where they stood.
- `reach-arm-two-equal-contacts` meets one low point twice from the same crouch.
- `reach-arm-two-depths` meets a shallower and then a lower point.
- `reach-arm-fixed-contact-from-a-translating-trunk` keeps a fixed contact while the trunk moves at least 1 cm away from the crouch.
- `reach-arm-between-stroke-beyond-the-arm` leans the shoulder toward a stroke's far end.

Every case also keeps the bounds every motion keeps: contact, slip, clearance, joint range, continuity and balance.
