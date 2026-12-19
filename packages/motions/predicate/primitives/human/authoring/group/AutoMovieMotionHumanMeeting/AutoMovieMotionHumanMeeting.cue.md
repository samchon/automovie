# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.cue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a cue for an entity to answer with its own movement, moving no body part; the Motion compiler publishes the cue for the target entity's movement to consume.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and wraps the supplied props in the literal `cue` operation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.cue gives an entity a cue it answers with its own movement. The public SDK test "cue reaches the cued entity's track once, at its instant", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, plays an `m-average` rider. The rider declares `cue({ entity: "horse", name: "legAid", time: "aid" })` on phases `sit` 0.6 s and `aid` 0.5 s, beside an `AutoMovieArchetypeHorse` entity whose plan records the cues it receives. The test requires the horse to receive exactly one cue, `legAid`, at the film second of the rider's `aid` event. It passes at HEAD.

The test does not measure several cues, a cue to a vehicle, a body other than `m-average`, or the entity's answering movement.
