# src/services/AutoMovieKinematicsStatementReads.ts#AutoMovieKinematicsStatementReads.find

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`find` calls `findReads` in `src/internal/staging-reading/`. The tree of joints, the couplings and the ranges come from the admitted rigs. The frames, the compared values, who leads and what an author lets move come from the statements. The scene gives only which bodies are fixed. No name is read.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Way between two frames: every coordinate from each link up to the root, less what both walks share, because a movement above both carries them together (`findWays.ts`). It is the method of `relPoseConfVariables` in humanoid-path-planner/hpp-constraints `04a7055d`, `src/explicit/input-configurations.hh` lines 49-75.
- Common mass: every coordinate above a link with a mass, and the root of each of the bodies.
- Several comparisons in one statement: the union of their ways (`readSources.ts`).

It has no constant, tolerance or limit. The lists are complete, and an entry may have no effect in some pose.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsStatementReads.test.ts` compares the lists with hand counts on a body with ball joints, on one with two carriers and on a driven chain. One test moves each coordinate of random trees and measures the place of one frame in the other: what is not listed changes nothing, and what is listed changes it. That test covers turning and sliding joints and no ball joint. Others check which side of a wish or a relation may move, a target on another body, a link without a mass, and that both directions of the lists agree. The function has no refusal.

The tests are written and were not run, so the promise is not confirmed. Repair: run the file, and correct what fails.

- satisfied: false
