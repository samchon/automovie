# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares one prop path while several hands hold it, each hand with its site and interval; the Motion compiler coordinates the holders on the shared prop trajectory.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyShare` operation carrying the prop, holders and poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("share closes this performer's hands on their sites together ...") lifts a steel bar held by both hands 0.05 m and 0.12 m. It checks that both hands grip the bar, and plays the lifts to check that each handle stays in its grip socket with the grip closed from the contact to the release, that each handle rises by the lift, and that every motion bound is kept. It also checks the refusals of a hold this performer has no hand in and of a fixed prop. The test fails until #5391 is resolved. On HEAD, both grip sockets lie 48.6 mm off their handles during the lifts.
