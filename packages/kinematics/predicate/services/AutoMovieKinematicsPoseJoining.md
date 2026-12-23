# src/services/AutoMovieKinematicsPoseJoining.ts#AutoMovieKinematicsPoseJoining.join

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. The poses that it reads, the joined frames and the tolerance decide the knots.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the rule for the rate at a knot, with its source, and the bound that turns the error in the middle into one for the whole interval.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsPoseJoining.test.ts` replaces the solve by known functions of time on a driven chain: a cubic that needs no further knot, a sine whose error is compared at many seconds, a jump of a rate, and a correction that ends at nothing. The tests cannot pass before the body exists.

- satisfied: false
