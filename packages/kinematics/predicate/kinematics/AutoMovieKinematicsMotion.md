# src/kinematics/AutoMovieKinematicsMotion.ts#AutoMovieKinematicsMotion.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/placed-continuity/measureContinuity.ts` inspects observed custody, placement and displacement. The earlier binding also owned cue compilation and particle trajectories. Now `../compiler/src/internal/session/statelessMotion.ts` supplies the operation table from `../compiler/src/internal/effect-runtime/presentation.ts`. Compiler admits each cue and preserves its findings. `../physics/src/services/AutoMoviePhysicsEffect.ts` and `AutoMoviePhysicsFluid.ts` prepare the respective physical readers. Kinematics receives the operations as an argument and never reads a recipe or a fluid domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A cut, broken or unavailable step needs no endpoint lookup. A continuous step reads the supplied endpoints.
- Direct calculation: reviewed and applied. The default step uses displacement and normalized quaternion angle on the supplied endpoints.
- Solving: reviewed and inapplicable. No unknown pose or physical response remains in an observation.
- Decomposition: reviewed and applied. Each binding owns its audit. The supplied operation table is independent of that audit.
- Bounds: reviewed and applied. The step compares finite measurements with the supplied inclusive limits. An unavailable step returns unsupported before looking up a placement.
- Simplification: reviewed and applied. For a mutable source only the three methods are bound once.
- Approximation: reviewed and inapplicable. Construction forwards references. Observed endpoints are measured directly without interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The binding keeps its own inspection and shares the frozen operation table. A reader keeps the recipe snapshot used at its creation. Seeking within that reader does not compile the cues again.

- satisfied: true

# src/kinematics/AutoMovieKinematicsMotion.ts#AutoMovieKinematicsMotion.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`../compiler/src/internal/placed-continuity/installMotion.ts` installs the Compiler operation table once. The returned getter supplies that family alongside either the default placement checks or the caller's observer. Cue handling remains in Compiler and sampling remains in Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Installing and retrieving the family invokes zero inspections and zero readers.
- Direct calculation: reviewed and applied. One call to `create` and one closure suffice. The getter returns a captured reference.
- Solving: reviewed and inapplicable. Installation has no physical or geometric unknown.
- Decomposition: reviewed and applied. The injected audit remains specific to its installation. Fluid domains and particle streams are supplied only to their separate operations.
- Bounds: reviewed and inapplicable. Reference retrieval has no search or iteration.
- Simplification: reviewed and applied. Repeated access returns the same installed family without another construction.
- Approximation: reviewed and inapplicable. Retrieval preserves the exact family and every finding comes from the selected operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each installation captures one family. The getter returns it without rebuilding the operation table or retaining another installation's audit.

- satisfied: true
