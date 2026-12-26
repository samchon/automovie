# src/services/AutoMovieKinematicsMassSupport.ts#AutoMovieKinematicsMassSupport.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the masses of a motion, its contacts with their friction and limits, and the asked force. The call path has 338 declarations in 156 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Computes static/dynamic wrench support regions via 0-LP coplanar equivalence (`measureFlatSupport.ts`), 5-check-certified active-set projection (`solveActiveProjection.ts`), Farkas dual feasibility (`findBoundedFeasiblePlace.ts`), and interior-point QP (`solveQuadraticInterior.ts`). Every internal solver tolerance and limit in the call path states its origin, unit, and scale (`packages/geometry/src/internal/quadratic-program/{quadraticProgram/solveQuadraticInterior,equilibrateQuadraticCoefficients,prepareKktFactor}.ts` in `a89d772a9c`, and `mass-movement/{buildBoundedSystem,findBoundedFeasiblePlace,prepareBoundedSupportSolver,probeUnboxedDirection,solveActiveProjection}.ts` in Wave 5).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The check reads a single moment. `measureFlatSupport` handles parallel forces where that reduction is exact. Tilted frictionless contacts and simultaneous limits can require the full spatial constraints. `findBoundedFeasiblePlace` uses a Farkas dual bound to certify empty support. Missing contacts and unknown friction produce `missing` findings.

At zero resultant, moving the centre leaves the moment unchanged. `measureMassLoads` accepts zero reactions directly only if the moment vanishes and every stated force, cap and axial interval admits zero. Otherwise `braceMassLoad` balances the corner forces and moments together, using mandatory force components for scale when the wrench vanishes. A contradictory cap or primal infeasibility rules out support. Inconclusive searches produce `undecided` findings.

The selected units in `AutoMovieKinematicsMassSupport.test.ts`, `prepareBearingReader.test.ts` and `phase2MassSupport.test.ts` check opposite pressures, signed axle loads, torque, force caps, oblique normals and direct versus prepared reserves. They include force and moment checks on individual contacts and a comparison between an external lift and free fall.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

All 22 selected support units passed on the working tree based on `b8953db202`. The broader promise still needs the engine run on the revised source, including `measureBoundedSupport.test.ts`, `prepareReserveReader.test.ts`, `AutoMovieKinematicsMassMovement.test.ts` and the rest of `AutoMovieKinematicsMassSupport.test.ts`.

- satisfied: false
