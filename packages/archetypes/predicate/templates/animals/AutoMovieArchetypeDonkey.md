# src/templates/animals/AutoMovieArchetypeDonkey.ts#AutoMovieArchetypeDonkey.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDonkey.part` delegates once to `src/internal/templates/fauna/animal-parts/declareEquidPart.ts#declareEquidPart` with `HORSE_BODY` merged with authored `params.body`, `EQUID_JOINTS`, `DONKEY_ARCHETYPE` reference height/girth/mass, `material: "skin"`, and `footMaterial: "hoof"` via `declareSpeciesPart`. The public file and helpers under `src/internal/templates/fauna/` import only `@automovie/interface`, public primitives, public templates, and fauna-local helpers (including the `AutoMovieArchetypeEquid` type support module) without cycles or cross-builder private imports. Authored dimensions, body overrides, colors, tack, and symbolic measures pass unchanged; geometry, placement, fit, mass, motion, clearance, and findings belong to the compiler and geometry/physics engines.

- satisfied: true
