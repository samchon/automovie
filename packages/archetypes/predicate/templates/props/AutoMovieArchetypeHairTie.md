# src/templates/props/AutoMovieArchetypeHairTie.ts#AutoMovieArchetypeHairTie.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHairTie.part` delegates directly to `declareHairTiePart` in `src/internal/templates/hair-tie/hair-tie/declareHairTiePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/hair-tie/`, composing `@automovie/interface` and public `AutoMovieArchetypePart`.

`declareHairTiePart` selects `kind` (default `"elasticBand"`), resolves `diameter`, `thickness`, `stretch`, and `kg` via `ownSizes` (tracking `params.widest`), defaults `widest` symbolically to `2.5 * diameter`, and declares two torus-arc bends (`bendLeft`, `bendRight`) each carrying a local `hairTieBend` draw law (`halfSide: { type: "run", rise: "radius", angle: "end" }`) and `front`/`back` ports joined by `strandFront` and `strandBack` lines. Slide joints `stretch` and follower `stretchRight` are linked by `geared("stretchRight", "stretch", 1)` and `sidesAlike` symmetry. Sites expose `wristWear`, `hairWear`, `leftStretchGrip`, `rightStretchGrip`, and `mouthGrip`. It wraps the assembly with `AutoMovieArchetypePart.assemble`/`use`/`forwarded` under the `hairTie` draw family enforcing `diameter - thickness > 0` (`"A loop has an opening inside its band."`) and `widest - diameter - 2*stretch >= 0` (`"A loop draws out no wider than its elastic gives."`).

The Model Compiler and geometry/physics engines evaluate `run` draw laws, arc meshes, inter-port strand lines, slide couplings, symmetry, mass allocation, and site frames; no local calculation, tolerance, hidden repair, or store exists here.

- satisfied: true
