# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.duet

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two performers play one act under one name and start together. The common start is a join that the compiler resolves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is the ensemble of two, and the two plays are handed over as data.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both occurrences have to carry the act's name and begin at the later of the two prefixes' ends, which is two seconds in the test.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.ensemble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Any number of performers play one act under one name. Their common start is a join that the compiler resolves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The plays are given in the order of the tracks, and each only receives the act's name as its id.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three people with prefixes of 1, 2.5 and 0.5 seconds must start together at 2.5 seconds, each with an own length read from the played film.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.key

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It names one action of one performer. Which action that is, is found by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Two names are put together.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The keys of both roles of a duet are compared with the performer and the action that the played film reports.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.modify

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A play that a template returned gets additions or gives up parts. The changed declaration is compiled like any other.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It writes a new play and leaves the old one alone.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A changed stand is played on two bodies. The chest has to bend by the stated degrees and to the other side in the mirror image, and an eye has to face the stated place. The yielded arms, a second change, the cut and the repeats are read in the declaration. An added face and a changed manner are read by no test.

- satisfied: false

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.subject

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One performer's track begins empty.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Nothing but the name and a location is kept.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Almost every suite and case in this package starts with it, and a missing location is reported by the chain's own test.

- satisfied: true

# src/primitives/human/chain/AutoMovieMotionHumanChain.ts#AutoMovieMotionHumanChain.together

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Several tracks start their next play after all of the earlier ones are over. When that is, is known only after compiling.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The earlier actions are listed by name in the join.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two people with different prefixes must start at three seconds, when the later one is ready. When the later prefix is cut, they must start at the cut. An overlay that outlasts its carrier is in no test.

- satisfied: false
