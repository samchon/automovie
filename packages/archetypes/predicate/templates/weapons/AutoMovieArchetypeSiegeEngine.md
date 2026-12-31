# src/templates/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareSiegeEnginePart.ts#declareSiegeEnginePart`, composing `uprightA`, `uprightB`, `base`, hinged `arm` (with `slingTip` port), either `pullRopes` (`pull === "crew"`) or `counterweight` (carrying measured weight when `counterweight` is supplied), hinged `pouch` (positioned by `sling` mode `"folded"`/`"hung"` with `slingMount` port), endless-hinge `winchDrum`, sliding `releasePin`, routed `lines.sling` connecting `arm.slingTip` to `pouch.slingMount` with length `slingLength`, and `frame`/`pin`/`pouch`/`winch` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `pull`, `sling`, `armLength`, `axleHeight`, `frameWidth`, `counterweight`, `slingLength`, `pinLength`, `pinTravel`, `totalKg`, `kg` and `colors` pass unchanged. Geometry, line routing, mass allocation, kinematics and findings belong to Compiler, Geometry, Physics and Kinematics.

- satisfied: true
