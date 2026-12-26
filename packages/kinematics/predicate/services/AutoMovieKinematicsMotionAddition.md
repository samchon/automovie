# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 862 declarations in 449 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Applies declared motion-addition laws from declared coordinate and staging tolerances. Every internal solver tolerance and limit in the call path states its origin, unit, and scale (`packages/geometry/src/internal/quadratic-program/{prepareKktFactor,equilibrateQuadraticCoefficients,quadraticProgram/solveQuadraticInterior}.ts` and `dense-linear-algebra/prepareIncrementalLdl.ts` in `a89d772a9c`, plus kinematics `pose-solve/` and `ranked-program/` files in `904118e9b1` and Wave 5).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/motion-addition/addLaws.ts:43-250`): derives curve tolerances from `coordinateTolerance` and staging tolerances (no output-frame-rate sampling), isolates invalid targets/laws per addition, breaks trailing cycles by dropping only the ring-closing addition with a `cycle` finding (`orderLags`), and emits warnings for zero-tolerance channels and abrupt jumps via `answerWith`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMotionAddition.test.ts` (28 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionAddition.test.ts` (28 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 866 declarations in 451 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Applies declared motion-addition laws from declared coordinate and staging tolerances. Every internal solver tolerance and limit in the call path states its origin, unit, and scale (`packages/geometry/src/internal/quadratic-program/{prepareKktFactor,equilibrateQuadraticCoefficients,quadraticProgram/solveQuadraticInterior}.ts` and `dense-linear-algebra/prepareIncrementalLdl.ts` in `a89d772a9c`, plus kinematics `pose-solve/` and `ranked-program/` files in `904118e9b1` and Wave 5).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/motion-addition/tolerateFactors.ts:24-66`): stateless deterministic pass that inspects only additions with `follows` (returning `[]` when none exist), derives factor tolerances directly from `coordinateTolerance` and staging tolerances without output-frame-rate sampling, and returns `Infinity` for zero-movement additions. Covered by `packages/kinematics/src/services/AutoMovieKinematicsMotionAdditionTolerate.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionAdditionTolerate.test.ts` (1 case). Verifies `tolerate` returns empty for unfollowed additions and scale-invariant factor tolerance inversely proportional to addition amplitude across scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 1509 declarations in 843 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

At each boundary `motion-addition/raiseFrames.ts` uses `least-work/comparedFrames.ts` to count the frame targets before the original index in `on`. Each occupies two entries, the target followed by its axes. The demand is already in world coordinates. Its target determines both the mass dependency and the pose and rates compared at rest. `AutoMovieKinematicsPoseSolve.solve` supplies poses at the surviving keys. `pose-joining/joinPoses.ts` joins the differences with cubic Hermite interpolation and cites [Lee and Shin](https://doi.org/10.1145/311535.311539) for the displacement curves.

The method still lacks a derivation for the 20-round cap and the fixed `ALIKE` comparisons across distances, angular quantities and rates. `raisingSeconds.ts` also merges keys within a microsecond and excludes keys within an additional quarter of a fade width. The comments explain the purpose of these limits but do not establish the scales they cover. Track those bounds under #7570.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`motion-addition/raiseFrames.ts` skips parts without unknowns and solves at the keys of `raisingSeconds`, sharing the endpoint read with the solve when it cannot fade. `isRested` checks the requested components and rates on the resolved target. A mass-dependent target keeps the solve. `readNear` reports missing body poses, and `solveKey` accumulates the largest residual and its time span for each missed statement. In the held cases of “mixed additions keep their original targets” the ordered findings contain exactly one conflict on the source statement for the full second, including the 0.1 m maximum at the last boundary. The free cases produce no findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieKinematicsMotionAddition.raise.test.ts` calls `add` and `raise` on a fixed row of two hinges and a free 1 kg block with a separate moving guide. “Mixed additions keep their original targets” varies coordinate and frame order, missing earlier demands, mass frames, holds and ramps. The endpoints and midpoint check displacement, quaternion differences and both rates. The previous four-link chain cases include a part without unknowns, where no correction can be written.

`packages/compiler/src/internal/staging-compilation/raiseFrames.test.ts` compiles a bent arm of three half-metre links and a separate row of hinges. “Mixed targets follow the named axes” checks the tip in axes rotated by coordinate additions, the shared turn of the row, both joint rates and findings under permutations and cancellation. Cancellation at the beginning leaves the bodies at rest. Cancellation halfway through preserves the earlier movement.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedPart.moved

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the wanted frame curves of the additions, the second and the side. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: for each frame the first addition whose interval holds the second gives the entry, and its place and attitude curves are evaluated at that second (`frame-adding/movedAt.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing; a frame has no entry only where no addition moves it at that second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

It is reached only through `MotionAddition.raise`, whose call path changed since CI commit d7d2963f66 (compared to 89e1166bbc), and no finished CI run has reported on this source. Repair: run unit (engine) on the head and judge again.

- satisfied: false
