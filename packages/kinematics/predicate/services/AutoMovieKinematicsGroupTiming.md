# src/services/AutoMovieKinematicsGroupTiming.ts#AutoMovieKinematicsGroupTiming.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function reads addresses, seconds and the kinds of events. An id is compared with other ids. Two names have a meaning, `begin` and `end`, which are the instants by which any group tells when it lasts. They name no action and no body.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Own rule: the instants of the group first, then the first and the last event below it. No number of its own decides anything, and nothing is refused.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsGroupTiming.test.ts` reads a group with its own instants, one without them, two passes, an open statement, an instant that was not reached and a group without any event. The expected seconds are read off the lists.

The file was never run. Repair: run it, and correct what fails.

- satisfied: false
