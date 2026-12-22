# src/primitives/human/authoring/contact/AutoMovieMotionHumanContact.ts#AutoMovieMotionHumanContact.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `contact` operation comes back. It names a part of the body, the kind of contact, what the part touches and the two instants between which it does. The outcome is the contact itself. The seconds of the instants, the place on the skin and the check that the part is there are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the author's record in the operation and changes none of it. It brings nothing to the place: another operation of the action does.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanContact.test.ts` brings the right palm to the performer's nose, holds it there and takes it away. It asks for an open contact halfway through the stay, for none halfway up or halfway back, and for a palm on the nose at the arrival.
