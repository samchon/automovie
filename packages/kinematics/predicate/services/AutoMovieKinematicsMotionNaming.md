# src/services/AutoMovieKinematicsMotionNaming.ts#AutoMovieKinematicsMotionNaming.index

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The whole function lists ids of the written motion. No id has a meaning beyond being a key.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Nothing is computed. Missing: the count that shows the cost beside the first frame of a motion.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionNaming.test.ts` compares the numbers with the lists of three unlike bodies. It waits for the reading and the writing of a motion, which have no body yet.

- satisfied: false
