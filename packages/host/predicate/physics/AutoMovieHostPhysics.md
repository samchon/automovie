# src/physics/AutoMovieHostPhysics.ts#AutoMovieHostPhysics.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root, module and destination come from the caller; the compiler owns the simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/physics/writeStagedSimulation.ts` stages the archive and manifest in a private sibling `.physics-*` directory, takes a process-ticket lease via `reserveRenderOutput`/`releaseRenderOutput`, restores any prior archive on rename failure, keeps the staging directory holding `.previous` when restore itself fails, and sets `cause` on combined `AggregateError`s. Verified on Windows in `internal/physics/writeStagedSimulation.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/physics/runProductionPhysics.ts` admits `maximumBytes` as a positive safe integer (rejecting `NaN`, non-positive, infinite or fractional limits with `RangeError`). Verified via `AutoMovieHostPhysics.run` in `internal/physics/writeStagedSimulation.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

`internal/physics/writeStagedSimulation.test.ts` tests invalid `maximumBytes` through `AutoMovieHostPhysics.run` and failed restore / rollback on `writeStagedSimulation`; end-to-end module and destination variation through `AutoMovieHostPhysics.run` remains in internal tests (`runProductionPhysics.test.ts`). Repair: add a public test through `AutoMovieHostPhysics.run` that varies modules and destinations.

- satisfied: false
