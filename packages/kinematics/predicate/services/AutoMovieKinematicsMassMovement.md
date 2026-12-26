# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the phases, contacts, masses and wishes that the declaration and the rigs give. The earlier identifier scan found mechanism and geometry terms such as joint kinds, lever arm and wheel axle. The lean calculation selects a representation by frequency and elapsed time alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`mass-movement/solveMassLean.ts` solves the same inverted pendulum equation on each supported interval. For frequency w and duration T with wT at most one, it integrates the quadratic load with zero initial response. The first omitted terms of the two dimensionless series are bounded by 1/19! and 2/20!, and subsequent terms shrink by at least a factor of 420. Longer intervals use decaying exponentials measured from opposite ends. Both forms propagate the boundary condition through the original knots, including changes of carried mass.

Plans common-mass support, lean, and flight trajectories using closed-form exponential/cubic laws and certified wrench support regions. Every internal solver tolerance and limit in the call path states its origin, unit, and scale (`mass-movement/{solveMassLean,fitContactWay}.ts` in `904118e9b1`, `mass-movement/{buildBoundedSystem,findBoundedFeasiblePlace,prepareBoundedSupportSolver,probeUnboxedDirection,solveActiveProjection}.ts` in Wave 5, and `packages/geometry/src/internal/quadratic-program/{quadraticProgram/solveQuadraticInterior,equilibrateQuadraticCoefficients,prepareKktFactor}.ts` in `a89d772a9c`).

The height that a chain to a contact allows has a closed form. With the reach s of the chain and the level distance d from its middle, `mass-movement/reachedHeights.ts` leaves the heights within the root of s² - d². It holds no tolerance and no step of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/mass-movement/moveCommonMasses.ts:47-189`): validates positive mass and non-empty phase duration per group, isolating invalid groups with `range`/`reference` findings while laying all remaining groups in deterministic bearer-first order, uses closed-form exponential or key-based cubics without output-frame-rate sampling, and reports end-of-flight misses and unknown axles via `answerWith`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMassMovement.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/kinematics/src/services/AutoMovieKinematicsMassMovement.test.ts` checks groups on moving contacts, alternating supports and flights, and reads both sides of each knot of a short angular momentum change at two masses and with either sign. `packages/kinematics/src/internal/mass-movement/solveMassLean.test.ts` compares an interval with its subdivision across the change of formula, checks a pulse against its integrated load, preserves the shift when mass joins and compares rotated cyclic paths. These controls leave the full engine check for this revision outstanding.

- satisfied: false
