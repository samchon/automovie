# src/templates/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declarePercussionRiflePart.ts#declarePercussionRiflePart`, composing `stock`, `foreStock`, `barrel`, sliding `trigger`, hinged `hammer`, `nipple`, sliding `ramrod` (with `hammer`, `nipple` and `ramrod` reading `colors.lock` before falling back to `colors.steel`), and optional drawn-only `cap` (when `cap === true`) plus public contact sites (`butt`, `cock`, `foreEnd`, `grip`, `hammer`, `mouth`, `nipple`, `ramrod`, `slingFront`, `slingRear`, `trigger`, `triggerFace`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `length`, `barrel`, `depth`, `width`, `kg`, `cap` and `colors` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact`. Geometry, mass allocation, joint motion and findings remain with the compiler and its geometry, physics and kinematics owners.

- satisfied: true
