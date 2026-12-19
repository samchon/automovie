# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares both hands juggling props in an authored siteswap with height, dwell and count; the Motion compiler plans every throw, flight and catch.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyJuggle` operation containing the pattern and props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("juggle throws each beat of the siteswap from alternating hands ...") compiles a `31` siteswap of two balls, for the `m-average` and `f-small` bodies. It checks one launch and one `throw` event per throw from alternating hands starting at the start instant, that doubling the height lengthens the air time by the square root of two, that a stated drop is not caught, that the same juggle launches the same velocities, and the refusals of the wrong count of balls and of a ball the hand does not hold. The test fails until #5392 is resolved. On HEAD, compiling the juggle throws "flight: an act plans one ballistic flight at most".
