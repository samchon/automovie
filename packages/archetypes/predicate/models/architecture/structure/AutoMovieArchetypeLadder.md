# src/models/architecture/structure/AutoMovieArchetypeLadder.ts#AutoMovieArchetypeLadder.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two rails and one repeated rung are declared, plumb for a fixed ladder and leaning otherwise. The lean is the turn at which the working length meets a plane a quarter of it away, which the compiler solves.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rails run one spacing past the last rung and lie a radius outside the clear width. No angle is written for the 1 to 4 rule, only the plane it comes from.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeLadder.test.ts` spaces every rung along rails that lean 1 to 4 and refuses 1, 31 or a fraction of rungs and a clear width under the regulation's.

- satisfied: true
