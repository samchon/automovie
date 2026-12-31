# src/templates/props/AutoMovieArchetypeDressGlove.ts#AutoMovieArchetypeDressGlove.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDressGlove.part` delegates directly to `declareDressGlovePart` in `src/internal/templates/dress-glove/dress-glove/declareDressGlovePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/dress-glove/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareDressGlovePart` selects `kind` (default `"leather"`), `side` (default `"right"`), `matter` (`MATTER[kind]`), `color`, and `build` (`DRESS_GLOVE_BUILD` merged with `params.build`), resolving sizes via `ownSizes` (dropping `reference.mass` when sizes or `build` change). Using symbolic `MEASURE`, `quotient`, `scaled`, and `chamferedSection` AST declarations, it builds hollow loft `cuff` and `palm`, extruded `web` with four circular finger holes, angled thumb `digit1`/`tip1`, and four finger tubes/domes (`digit2..5`/`tip2..5`) joined via `AutoMovieArchetypePart.ref` to each digit's `tip` port. When `params.sheet` is supplied, `palm` and the digit tubes carry `{ type: "sheet", along: "y", ...params.sheet }`. Sites expose `wear`, `cuffMouth`, `cuffPull`, `indexTipPull`, and `middleTipPull`. It wraps the assembly with `AutoMovieArchetypePart.assemble`/`use`/`forwarded` under the `dressGlove` draw family enforcing positive `mass` (`"A weighed glove."`) and linear constraints for finger-stall palm depth, stall wall clearance, and little-finger tip clearance.

The Model Compiler and geometry/physics engines evaluate loft/extrusion/tube/dome solids, port attachments, sheet yields, mass allocation, and contact frames; no local solving, tolerances, hidden repairs, or stores run in this template.

- satisfied: true
