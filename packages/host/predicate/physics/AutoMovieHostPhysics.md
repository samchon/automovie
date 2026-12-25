# src/physics/AutoMovieHostPhysics.ts#AutoMovieHostPhysics.run

## @evidence .agents/skills/contracts/clauses.md#general-commands-and-explicit-state

Root, module and destination come from the caller; the compiler owns the simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#atomic-publication-and-clean-release

`internal/physics/writeStagedSimulation.ts:89-130` commits archive and manifest with two renames and no lease; an interrupt between them leaves the archive moved into `.physics-*`, and if the restore fails (`:115-124`) the `finally` at `:127-128` deletes the folder holding the only previous archive. Repair: keep the staging folder when restore fails, commit under a lease, set `cause`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#delivered-results-and-honest-findings

`internal/physics/runProductionPhysics.ts:28` passes `maximumBytes` without admission, so `NaN` or a negative value from a caller is used as a limit (only the CLI admits it). Repair: require a positive safe integer.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#public-verification-on-unrelated-inputs

No test calls this public unit; `internal/physics/runProductionPhysics.test.ts` and `writeStagedSimulation.test.ts` vary a missing export, motion limits and a failed manifest; `runPhysicsCommand.test.ts` replaces this unit with a mock. Repair: add a test through the public name that varies modules, destinations, byte limits and a failed restore.

- satisfied: false
