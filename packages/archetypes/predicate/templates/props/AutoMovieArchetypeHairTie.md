# src/templates/props/AutoMovieArchetypeHairTie.ts#AutoMovieArchetypeHairTie.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHairTie.part` delegates directly to `declareHairTiePart` in `src/internal/templates/hair-tie/hair-tie/declareHairTiePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/hair-tie/`, composing `@automovie/interface` and public `AutoMovieArchetypePart`.

`declareHairTiePart` selects `kind` (default `"elasticBand"`), resolves `diameter`, `thickness`, `stretch`, and `kg` via `ownSizes`, and declares two torus-arc bends (`bendLeft`, `bendRight`) each carrying a local `hairTieBend` draw law (`halfSide: { type: "run", rise: "radius", angle: "end" }`) and `front`/`back` ports joined by `strandFront` and `strandBack` lines. Slide joints `stretch` and follower `stretchRight` are linked by `geared("stretchRight", "stretch", 1)` and `sidesAlike` symmetry. Sites expose `wristWear`, `hairWear`, `leftStretchGrip`, `rightStretchGrip`, and `mouthGrip`.

The Model Compiler and geometry/physics engines evaluate `run` draw laws, arc meshes, inter-port strand lines, slide couplings, symmetry, mass allocation, and site frames; no local calculation, tolerance, hidden repair, or store exists here.

- satisfied: true
