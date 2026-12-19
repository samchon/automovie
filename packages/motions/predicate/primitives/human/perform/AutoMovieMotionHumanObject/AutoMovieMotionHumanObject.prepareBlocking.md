# src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareBlocking

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the scene's obstacles and the body's breadth and height to the compiler entry point `AutoMovieMotionObjectCompiler.blocking` and returns the reader it prepares. The reader names the nearest obstacle that blocks a straight floor stretch, or none.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanObject.prepareBlocking only forwards its arguments to `AutoMovieMotionObjectCompiler.blocking`; the clearance test runs in the compiler's certificate service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanObject.prepareBlocking returns the nearest obstacle a body of the stated breadth and height cannot pass along the stretch, with where the path first meets it. It returns none when the body passes beside, beneath or short of every obstacle. The public SDK test "object prepareBlocking names the nearest obstacle a body of its size cannot pass, and none it passes beside or beneath" in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.test.ts` checks this. A wall at 2 m blocks before a farther one listed first, and a stretch that stops short of it is free. A beam whose bottom lies above the body's height is passed beneath, and it blocks a taller body at 2 m. A post off the centre line is passed by a narrow body and blocks a broad one. The broad-body case fails until the compiler sweeps the body's breadth across solid obstacles (#5403).
