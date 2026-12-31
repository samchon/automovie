# src/templates/props/AutoMovieArchetypeHat.ts#AutoMovieArchetypeHat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHat.part` delegates directly to `declareHatPart` in `src/internal/templates/hat/hat-style/declareHatPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/hat/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareHatPart` dispatches by `params.style` to only the active hat builder:
- `brimHat` (default): closed loft `brim` and `crown` plus flat `top` loft using symbolic `MEASURE`/`quotient` (with `Math.PI` as an AST literal for `headRound / Math.PI`), with `grip`, `leftBrim`, `frontBrim`, and `seatSites` (`wear`, `crownTop`, `band`), plus `AutoMovieArchetypeDraw.draw` attaching `WORN_PROP_DRAW_UNITS`, numeric `fixed` bindings, `WORN_PROP_DRAW_BANDS.hat` when `sizes: "published"`, `choices.style` foreign-size limits against `HAT_STYLES`, and the pinch, crown-wall and head-room constraints.
- `baseballCap`: closed loft `side`, `dome` `crown`, and multi-station loft `visor` whose root/tip coordinates come from symbolic `ellipsePoints("capVisor")`, plus `visorPinch` group sites, bound via `cap.bind(hat)`.
- `beanie`: closed loft `cuff` and `dome` `crown`, optionally attaching `{ type: "sheet", along: "y", ...params.knit }` yield and mounting `cuff` from `crown`'s `cuff` port when `params.knit` is supplied.

The Model Compiler and geometry/physics engines evaluate loft/dome meshes, visor ellipse projections, sheet yield drape, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run here. Inactive styles are omitted.

- satisfied: true
