# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.duet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two performers play one act under one name and start together. The common start is a join that the compiler resolves.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is the ensemble of two.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both occurrences have to carry the act's name and begin at the later of the two prefixes' ends, which is two seconds in the test.

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.ensemble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Any number of performers play one act and receive each other's keys. Their join is resolved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys are built from names.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

It is tested through the duet. An act of three has no test.

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.modify

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A play that a template returned gets additions or gives up parts. The changed declaration is compiled like any other.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It writes a new play and leaves the old one alone.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The added part, the yielded arms and the cut are read in a test that also compares the given play with its former self.

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One performer's track begins empty.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Nothing but the name and a location is kept.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Almost every suite and case in this package starts with it, and a missing location is reported by the chain's own test.

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Several tracks start their next play after all of the earlier ones are over. When that is, is known only after compiling.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The earlier actions are listed by name in the join.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two people with different prefixes must start at three seconds, when the later one is ready.
