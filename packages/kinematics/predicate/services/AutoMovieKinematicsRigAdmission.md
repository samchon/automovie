# src/services/AutoMovieKinematicsRigAdmission.ts#AutoMovieKinematicsRigAdmission.admit

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. The rig decides everything: its links, joints, ranges, masses, sites and couplings. No name in the rig has a meaning beyond being equal to another name.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the method for the check of a mass (an inertia that some matter can have) and for an outline without a crossing, each with its source and its rounding.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsRigAdmission.test.ts` is written for three rigs that share no part: two bearing chains with ball joints, four bearing chains on two carriers, and a sliding base with driven hinges. It varies the order of the lists and breaks one rule at a time. The tests cannot pass before the body exists.

- satisfied: false
