# src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.ts#AutoMovieMotionHumanTool.cycles

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed `reachArm` operation whose clock opens the tool's work and return; the Motion compiler plans the repeated stroke and reports each cycle contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author supplies the work frame, cycle period and tool-specific motion. The arm and operation length share the declared stroke. The hammer fixture uses the measured wrist excursion in Leventhal et al. (PMC2901240) and the 2 Hz trial in Petrič et al. (doi:10.3389/fncom.2017.00045).

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `"cycles brings a hammer taken up from the bench onto the work, lands its face there at every contact it publishes, as many as authored, keeping the grip, for any body"` in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanTool.test.ts` (alongside `AutoMovieMotionHumanTool.binding.test.ts`) exercises `AutoMovieMotionHumanTool.cycles` through `AutoMovieCompiler.motion.prepare`.
