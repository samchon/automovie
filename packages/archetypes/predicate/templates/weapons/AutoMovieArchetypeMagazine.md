# src/templates/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareMagazinePart.ts#declareMagazinePart`, composing angled lower `shell` (tilted by `curve`), angled `upperShell` (tilted by `upperCurve`), left and right feed lips (`leftLip`/`rightLip` sized by `lip` and `lipLength`), `basePlate`, sliding `follower` offset by `followerDrop`, optional tapered top `round` (using `roundDiameter`, `roundLength`, `noseLength`, `tipDiameter`) when `loaded === true`, and `feed`/`grip`/`rest`/`follower`/`column` sites offset by `front` via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `loaded`, `length`, `width`, `depth`, `wall`, `basePlate`, `curve`, `upperCurve`, `lip`, `lipLength`, `front`, `follower`, `followerDrop`, `roundDiameter`, `roundLength`, `noseLength`, `tipDiameter`, `rounds`, `kg`, `build` overrides and `colors` pass unchanged using only symbolic `AutoMovieArchetypeMeasure` expressions. Geometry, mass allocation, kinematics and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
