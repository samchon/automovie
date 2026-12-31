# src/templates/vehicles/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/pram/declarePramPart.ts` and `src/templates/vehicles/AutoMovieArchetypePram.ts`) with full parity to `src/models/vehicles/land/AutoMovieArchetypePram.ts` and `src/internal/part-templates/land/declarePramPart.ts`: Bugaboo Fox 5 `BANDS`/`WHEEL`/`BUILD`/`COLORS`/`UNITS`/`REFERENCE`, `choices.size` (`published` vs `specimen` with required positive limits), reference defaults merged with caller `bindings` via `uses.drawn`, `unseeded: "midpoint"` when published, all 6 linear constraints (bassinet length, width, push-bar span, rear-wheel reach, spoke clearance, swivel clearance), bassinet floor and four walls (`FLOOR_SHARE = 0.2`, `WALL_SHARE = 0.1`), chassis legs/axles/pushBar, four spoked wheels with radial circle-course spokes, rolling bands (`*Road`), mark ports (`*Mark`), swivel vs fixed front casters (`frontLeftSwivel`/`frontRightSwivel`), optional 3-gore folding dome hood with `hoodFold` 0.5 follower coupling and `hoodEdge` port, optional parking brake pedal latching both rear wheels past `hold * travel`, `mirrorSides` symmetry, and `totalKg`. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

- satisfied: true
