# src/primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.face

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `reachFace` operation for touching, covering or wiping a face region, drinking, or holding a screen to an ear; the Motion compiler solves the hand, prop and head pose.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only creates the literal `{ type: "reachFace", props }` declaration from the given props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanReach.face lays a hand on a region of the performer's own face and takes it away. The case `reach-face-cover-forehead` of `packages/motions/src/executable/cases/feature/reachArmFeatures.ts` checks this. It is played by the public SDK feature suite `packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts` on the `m-average` body after a stand, composed through `AutoMovieMotionHumanChain`. It requires three things:

- the right palm covers the forehead within 1 cm at `hold`;
- the hand is back within 1 cm of where it started by the film's end;
- the play keeps the bounds every motion keeps: contact, slip, clearance, joint range, continuity and balance.
