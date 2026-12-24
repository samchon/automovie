# src/services/AutoMovieKinematicsSolveOrder.ts#AutoMovieKinematicsSolveOrder.order

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`order` calls `orderSolve` in `src/internal/solve-order/`. What each statement reads and may move comes from `AutoMovieKinematicsStatementReads`, who leads from the relations of the declaration, and what moves together without a statement from the couplings, dependent ranges, ball joints and relations of the rig. A body is told apart by its number alone, and a body that carries has no kind.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Unknowns that one statement or one tie of a rig holds together: disjoint sets, by `AutoMovieGeometryDependency.group`.
- Rings of parts: strongly connected components by two depth first passes, Sharir 1981, doi:10.1016/0898-1221(81)90008-0, by `AutoMovieGeometryDependency.couple`.
- Order of the rest: topological order that takes the free part with the least statement (`findParts.ts`).
- Carried body: a relation that fixes a whole relative place is a formula for the body that follows, the method of humanoid-path-planner/hpp-constraints `04a7055d`, `src/explicit/input-configurations.hh` lines 49-75 (`findCarried.ts`).

It has no constant, tolerance or limit.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsSolveOrder.test.ts` counts parts by hand on a body with two carriers, a driven chain, a load that two hold, bodies that carry each other, and a rig whose couplings tie its joints. It gives the bodies other names, lists the statements in 100 other orders and leaves roots known. For 200 random sets of statements a search of its own decides which unknowns reach each other, and must find the same parts. For the same sets it moves unknowns of one part and measures that the statements of the other parts do not change. The function has no refusal, because a ring is one part.

The tests are written and were not run, so the promise is not confirmed. Repair: run the file, and correct what fails.

- satisfied: false
