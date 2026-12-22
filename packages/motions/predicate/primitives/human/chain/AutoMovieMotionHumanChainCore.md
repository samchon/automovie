# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A play is appended as one occurrence with its program and its performer. The times are left to the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

An id is numbered from the place in the track when none is stated.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A track has to name and place plays that state neither id nor location, and two equal ids are refused at the second.

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The last action is cut or prolonged by a condition. The second of the cut is resolved when the film is made.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The condition is written onto the last action.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cut at a share must move the next action's entry to the instant at which the film really left the first.

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The last action starts at a stated cue, or lets one of its own instants fall on it. The shift this needs is the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A pin is added to those already there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A delayed start is played with a head movement that has to come along. The alignment of an inner instant has no test in this file.

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An instant of this track is named for others, with an offset if wanted.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a reference, and the offset is not added to anything.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Overlays and joins of the suite refer to instants this way, and two uses of one hold must keep their own anchors.

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Actions are laid over the last one. Several in one overlay follow each other, and separate overlays start together.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each following action is anchored to the end of the one before by name.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The entries of two actions in one overlay and of two overlays are read in seconds from the played film.
