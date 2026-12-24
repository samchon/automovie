# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A play is appended as one occurrence with its program and its performer. The times are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

An id is numbered from the place in the track when none is stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A track has to name and place plays that state neither id nor location, and two equal ids are refused at the second. The options `duration` and `interruptedBy` are read by no test here.

- satisfied: false

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.until

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The last action is cut or prolonged by a condition. The second of the cut is resolved when the film is made.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The condition is written onto the last action.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cut at a share must move the next action's entry to the instant at which the film really left the first. A cut at an instant of another performer must end the action there. A cut at a distance is in no test here.

- satisfied: false

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.sync

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The last action starts at a stated cue, or lets one of its own instants fall on it. The shift this needs is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A pin is added to those already there.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A delayed start is played with a head movement that has to come along. An inner instant pinned to a second must move the entry of the played action by just as much.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

An instant of this track is named for others, with an offset if wanted.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is a reference, and the offset is not added to anything.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Another track waits for a named instant with half a second added, and its entry is read from the played film.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChainCore.ts#AutoMovieMotionHumanChainCore.prototype.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Actions are laid over the last one, as one play, several in order or a track built apart. All of them are data. Several in one overlay follow each other, and separate overlays start together.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each following action is anchored to the end of the one before by name.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The entries of two actions in one overlay, of two overlays and of a track built apart are read in seconds from the played film. A track of another performer is refused.

- satisfied: true
