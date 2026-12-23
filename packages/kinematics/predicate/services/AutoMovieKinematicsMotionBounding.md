# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.bound

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function has no body yet, so its call path holds the common refusal alone. The curves, the links and the solids decide the bounds.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Missing: the source of the bound of a polynomial by its coefficients and of a turning solid by its radius, with the rounding that keeps both outside.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionBounding.test.ts` checks for three unlike bodies that every read place lies within the bound, that bounds shrink with the interval, and that a body at rest has no speed. The tests cannot pass before the body exists.

- satisfied: false
