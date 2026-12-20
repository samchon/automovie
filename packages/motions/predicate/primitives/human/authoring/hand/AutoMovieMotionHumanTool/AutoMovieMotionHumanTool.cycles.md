# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachArm` operation whose clock opens the tool's work and return; the Motion compiler plans the repeated stroke and reports each cycle contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author supplies the work frame, cycle period and tool-specific motion. The arm and operation length share the declared stroke. The hammer fixture uses the measured wrist excursion in Leventhal et al. (PMC2901240) and the 2 Hz trial in Petrič et al. (doi:10.3389/fncom.2017.00045).

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTool.cycles: Motion primitive. It returns a timed `reachArm` operation whose clock opens the tool's work and return; the Motion compiler plans the repeated stroke and reports each cycle contact. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts` ("tool cycles declares the approach, contact count and recovery") exercises `AutoMovieMotionHumanTool.cycles` directly and asserts that tool cycles declares the approach, contact count and recovery.
