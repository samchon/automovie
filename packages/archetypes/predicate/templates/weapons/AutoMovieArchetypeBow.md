# src/templates/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareBowPart.ts#declareBowPart`, composing either a hand bow (`riser`, `upperLimb`, `lowerLimb`, free bends on both limbs driven by `limbFlex`, sliding `string` leaf oriented along `+Z` with `control: "string"` carrying the moving `nock` site forwarded through `partSites`, and `grip`/`upperLimb`/`lowerLimb` sites) or a `crossbow` (`stock`, `prod` with optional free bend from `limbFlex`, sliding `trigger`, optional endless-hinge `crank` when `spanning !== "stirrup"`, and `grip`/`trigger`/`triggerFace` sites) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `spanning`, `length`, `drawTravel`, `triggerTravel`, `limbFlex`, `kg` and `material` pass unchanged without local placement, bend or mass calculation. Geometry, kinematics, bend evaluation, mass allocation and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
