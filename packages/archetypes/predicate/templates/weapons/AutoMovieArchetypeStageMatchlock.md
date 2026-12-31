# src/templates/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareMatchlockPart.ts#declareMatchlockPart`, composing `stock`, `barrel` (radius from `build.radius`), `pan` (size and placement from `lock.pan`, `lock.panSide`, `lock.panAhead`, `lock.panRise`), hinged `serpentine` (length, placement and `cock` range from `lock.serpentine`, `lock.side`, `lock.behind`, `lock.cock`), sliding `trigger` (travel from `build.triggerTravel`), optional `match` (radius and length from `lock.cord` and `lock.tail` when `lock !== undefined`), and public contact sites (`butt`, `cock`, `foreEnd`, `grip`, `match`, `mouth`, `pan`, `serpentine`, `slingFront`, `slingRear`, `trigger`, `triggerFace`, plus `jaw` when `lock !== undefined`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `length`, `barrel`, `depth`, `width`, `kg`, `build`, `lock` and `colors` pass unchanged with only symbolic `AutoMovieArchetypeMeasure` expressions. Geometry, mass allocation, kinematics and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
