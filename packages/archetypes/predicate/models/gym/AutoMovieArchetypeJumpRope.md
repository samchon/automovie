# src/models/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

In `src/internal/training-apparatus/declareJumpRope.ts`, `AutoMovieArchetypeJumpRope.create` accepts measured `matter` and declares the cable (straight or swung path between `leftGrip` and `rightGrip`) as a yielding cord via `cordOf` so it hangs, lags and whips; without measured `matter`, it remains rigid.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No expression in the 21 source files it reaches was found to compute mass, support, clearance, fit or placement. Their arithmetic composes authored sizes. The 1 hand-written constraint row in those files bounds the order and containment of those sizes for the compiler to check.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/executable/cases/gymCases.ts` and `src/executable/cases/gymMechanisms.test.ts` and `src/models/gym/AutoMovieArchetypeJumpRope.test.ts` call it and passed in CI run 51805852049 at `5800ea4073`; the archetypes source it reaches is unchanged since. The case harness reads the model's mass, the ends of its finite joint travels and its sites. A faulty case or test expects the finding for an input it cannot honour, and each parameter is named by a test, case, input table or band. Engine packages changed after that run and were not run again.

- satisfied: true
