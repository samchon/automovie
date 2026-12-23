# src/services/AutoMovieKinematicsHolderReading.ts#AutoMovieKinematicsHolderReading.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The relations of each phase, their stated leads, the bodies that are fixed and the seconds of the schedule decide a holder. `relationShares.ts` tells who leads and `wholeLeaders.ts` which relation gives a body its whole place. `readHolders.ts` asks both for every phase and keeps a leader only when its frame is rigid in a link. None of them reads a pose, an id or what a body is for.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The distance to what is fixed is a breadth first search over the relations, and a ring is a strongly connected component. Both stand in files of the order of a solve, which this service calls. Its own part is a rule and no method: a holder counts for a whole phase, and it is the world when no single link gives the whole place. The service has no constant, no tolerance and no limit that could end its work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsHolderReading.test.ts` lets a person, an excavator and a horse take a glass from a table with one link and hand it to another, with stated leads and without. Further tests vary parts of a share, contacts on one link and on two, leaders that name no link, rings of two to four bodies in several orders, a body that holds itself, bodies that come late or never, and one pose without length. Two tests read whole stagings of a person and of an excavator. The service refuses nothing.

Unproven: the two tests of whole stagings need `AutoMovieKinematicsStagingReading.read` and `AutoMovieKinematicsPhaseCut.cut`, whose bodies are missing. Repair: write those bodies and run the tests.

- satisfied: false
