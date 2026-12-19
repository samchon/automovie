# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It hands the authored seconds, or the distances with their origin and speed, to the compiler entry point `AutoMovieMotionCueCompiler.sectionWave`, which places one `section` cue per section or refuses the wave, and returns that result unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.sectionWave only forwards its wave to `AutoMovieMotionCueCompiler.sectionWave`; it computes no arrival second from a distance and speed itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.sectionWave returns one `section` cue per section, at its authored second or at `start + distance / speed`, and refuses a wave it cannot place. The public SDK tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` check this. "reads an untyped saved section wave by distance or by second" checks both forms of a saved wave that has no `type`. "times a section wave by its speed and refuses a section out of order, a speed that is not positive or no section" checks that a faster wave puts the second section earlier. It also checks the refusal at `distances[2]` of a section behind the one before it, which keeps the two sections placed before it, the refusal at `speed` of a zero speed with no track, and the refusal at `times` of a wave with no section.
