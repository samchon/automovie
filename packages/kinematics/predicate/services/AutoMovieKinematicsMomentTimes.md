# src/services/AutoMovieKinematicsMomentTimes.ts#AutoMovieKinematicsMomentTimes.solve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. The bounds, the preferences and the known seconds decide the result. No duration is assumed for any act.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the method that finds a contradicting ring among differences of times, and the method that meets the preferences under these bounds, each with its source and its rounding.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMomentTimes.test.ts` reads no rig. It checks times that were counted by hand for chains, for a ring, for an exact duration against a preferred one and for an event that never comes, and turns the lists around. The tests cannot pass before the body exists.

- satisfied: false
