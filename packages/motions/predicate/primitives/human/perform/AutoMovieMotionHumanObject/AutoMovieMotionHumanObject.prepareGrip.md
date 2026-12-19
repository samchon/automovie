# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareGrip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Given a grip and a performer, it declares the performer's grip socket or worn bone as a frame target. Given a body and a grip, it hands them to the compiler entry point `AutoMovieMotionObjectCompiler.grip` and returns the reader it prepares. That reader gives the attachment's world frame from resolved bones.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The target overload returns a `site` record (`gripLeft` or `gripRight`) or a `link` record built from the caller's grip and performer. The body overload only forwards its arguments to `AutoMovieMotionObjectCompiler.grip`. Neither computes a transform in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareGrip names a hand's grip socket, or a worn bone in place of it. On a body, it reads a socket on its hand with the hand bone's world turn, and a worn bone at that bone's own world frame. The public SDK test "object prepareGrip names the grip socket or the worn bone, and reads the socket on the hand bone with its turn" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` checks this. It checks the `gripLeft` site target of performer `b` and the `head` link target. On the bones of a standing performer played through `AutoMovieMotionHumanPerformance`, it checks that each socket carries its own hand's world rotation. Each socket lies away from its hand bone's origin and nearer to that hand than to the other one. The `head` grip reads the head bone's own world frame.
