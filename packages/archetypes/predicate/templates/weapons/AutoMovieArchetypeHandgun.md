# src/templates/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareHandgunPart.ts#declareHandgunPart`, emitting `barrel`, `grip`, and frame-specific leaves (`slide`/`trigger`/`magazine`/`slideStop`/`magazineRelease` and optional `chamberRound` when `loaded === true` for `fullSize`/`compact`; `cylinder` with six angularly spaced `chamber1..chamber6` leaf sites computed via symbolic `AutoMovieArchetypeMeasure.sin`/`cos` and forwarded via `partSites`, optional `round1..round6` when `loaded === true`, `hammer`, `gate` and `trigger` for `revolver`; `cock`, `frizzen`, `trigger` and optional `ball` when `loaded === true` for `flintlock`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `frame`, `loaded`, `length`, `width`, `height`, `barrel`, `triggerTravel`, `kg` and all color fields (`steel`, `grip`, `stock`, `fittings`, `magazine`, `rounds`, `ball`) pass unchanged without local solving or hidden calculations. Geometry, mass allocation, kinematics and findings belong to Compiler, Geometry and Kinematics.

- satisfied: true
