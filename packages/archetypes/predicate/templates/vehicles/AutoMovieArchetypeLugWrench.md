# src/templates/vehicles/AutoMovieArchetypeLugWrench.ts#AutoMovieArchetypeLugWrench.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLugWrench.part` delegates once (no parameter initializer) to `AutoMovieArchetypeWheelService.partWrench`, matching legacy delegation without duplicating wrench geometry. Zero imports from `models/` or `internal/part-templates/`, and zero runtime cycle inside `internal/templates/transport/part-templates/wheel-service/heldWrench.ts` (`WHEEL_SERVICE_SIZE` is imported directly and `AutoMovieArchetypeWheelService` is `import type`). `heldWrench` uses `AutoMovieArchetypeHeldTool` (from `templates/mechanisms/`) with a hexagonal socket wall/back, turned drawing finish, `drive` and `grip` sites, and `totalKg`. Note: `heldWrench` still lives under the copied `internal/templates/transport/part-templates/` tree pending transport wrapper cleanup.

Unresolved path: `heldWrench` still lives in the copied `src/internal/templates/transport/part-templates/` tree pending transport wrapper cleanup; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
