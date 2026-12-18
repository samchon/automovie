# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `gripDrive` operation from its props.
