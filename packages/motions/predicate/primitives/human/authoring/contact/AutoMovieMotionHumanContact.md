# src/primitives/human/authoring/contact/AutoMovieMotionHumanContact.ts#AutoMovieMotionHumanContact.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One `contact` operation comes back. It names a part of the body, the kind of contact, what the part touches and the two instants between which it does. The outcome is the contact itself. The seconds of the instants, the place on the skin and the check that the part is there are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the author's record in the operation and changes none of it. It brings nothing to the place: another operation of the action does.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanContact.test.ts` brings the tip of the right index finger of two unlike people to their own nose, holds it there and takes it away. It asks for no contact on the way up, an open contact through the whole stay, none on the way back, and the fingertip on the nose at the arrival. A prop as the support, another part, another kind of contact and a part that is not there at the stated instant have no case. The last of these has to be refused.

- satisfied: false
