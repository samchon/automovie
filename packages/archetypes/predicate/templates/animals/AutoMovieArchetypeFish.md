# src/templates/animals/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/aquatic/animal-parts/declareFishPart.ts#declareFishPart`, composing `@automovie/interface`, public primitives and public templates through owned helpers in `src/internal/templates/aquatic/`. It forwards authored profile sections, peduncle, `dorsal` station (omitting `dorsalMount` when out of range so the compiler reports the fault), fins, bend, fin-beat, `sizes` (`"specimen"` omits `totalKg` on both the top assembly and `declareSegmentChainPart` body chain when `massKg` is absent — no manufactured zero or default mass), mass, material and drawing values into segment-chain, plate, web and joint declarations. Geometry, Kinematics and Compiler evaluate chain morphology, bends, shapes, mass and findings.

- satisfied: true
