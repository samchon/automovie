# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.push

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carrier pushed, pulled or dragged by handles with resistance, optional path and instants; the Motion compiler solves the hands, lean and carrier travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It invokes no helper and returns the literal `custodyPush` operation from the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("push keeps the hands closed on the carrier's handles ...") plays a performer pushing a steel bar by its right handle 0.05 m and 0.1 m along the floor. It checks that the handle stays in the grip socket with the grip closed from the contact to the release, that the handle travels the stated distance, and that every motion bound is kept. It also compiles a two-handed push for grips of both hands, and checks the refusal of a path that carries a handle beyond reach. The test fails until #5391 is resolved. On HEAD, the right grip socket lies 48.6 mm off the handle at 0.9 s. The 0.05 m push also jumps the right fingers 72.6 mm in one frame and turns the index tip 99.9 degrees at 0.40 s.
