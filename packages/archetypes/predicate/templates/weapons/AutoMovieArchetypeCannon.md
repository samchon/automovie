# src/templates/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareCannonPart.ts#declareCannonPart`, applying mortar `model` presets from `AutoMovieArchetypeCannon.MODELS.mortar` before falling back to kind defaults and emitting `mortar`, `swivelGun`, `fieldGun` or `navalGun` leaves, sites and rolling bands via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. On `fieldGun` and `navalGun`, `leftWheel`/`rightWheel` carry leaf-local `hub` sites forwarded as `leftWheel`/`leftSpin` and `rightWheel`/`rightSpin` along with `leftRoad`/`rightRoad` rolling bands bound to their wheel joints. On `navalGun`, four truck wheels (`foreLeftWheel`, `foreRightWheel`, `hindLeftWheel`, `hindRightWheel`) are emitted with endless hinges, forwarded `foreLeftSpin..hindRightSpin` sites and matching rolling bands. Authored inputs pass unchanged; geometry, mass allocation, rolling constraints and findings belong to Compiler, Geometry, Physics and Kinematics.

- satisfied: true
