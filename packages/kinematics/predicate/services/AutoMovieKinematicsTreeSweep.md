# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. The tree, the joints' axes, the masses and the pose decide the result.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the source of the recursive pass over a tree of links and of the derivative of a ball joint's swing and twist, with the behaviour near half a turn of swing.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsTreeSweep.test.ts` checks three unlike rigs: frames of known poses by hand, derivatives against differences of frames, and the centre of mass against the sum over the links. The tests cannot pass before the body exists.

- satisfied: false
