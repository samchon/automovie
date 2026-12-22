# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A tempo and a count are declared as a cue track. The seconds of the beats and downbeats are placed by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Sixty is not divided by the tempo here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A lone beat, a bar of one, a fractional tempo and a negative start are placed in the suite, and more beats than an array holds are refused.

# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Lines with their phrases and marks are declared, and their cues follow on the film's clock.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Times inside a line stay as the author wrote them.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Cues are compared over several lines. A mark outside its line, a repeated one and a repeated id are refused at their own paths.

# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Published labels are chosen from an authored list.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The list is neither sorted nor filtered in this function.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The placed cues have to be in order of time and hold only the asked labels, and none for a label that is absent.

# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A preparatory word and the command that executes it are declared per order.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The caution is not subtracted from the command's second.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each caution must come before its command, and an overlap or a negative second has to be refused.

# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Sections answer at named seconds or as a wave with a speed passes them.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Distances are not divided by the speed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The seconds of a wave are compared for distances and for stated times, and a wrong order, a speed of zero and no section are refused.
