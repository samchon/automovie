# src/templates/animals/AutoMovieArchetypeSquid.ts#AutoMovieArchetypeSquid.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/aquatic/animal-parts/declareSquidPart.ts#declareSquidPart`. When `build` is provided it delegates to `src/internal/templates/aquatic/animal-parts/declareSquidBuildPart.ts#declareSquidBuildPart`, composing the pulsing `mantle` tube, bowed loft fins (`leftFin`, `rightFin` with `bends`), `head`, eyes, `funnel`, multi-link arms (`limb{n}Link{k}`) and multi-link tentacles (`leftLimbLink{k}`, `rightLimbLink{k}`) with verbatim `totalKg` (including `0`). Otherwise it composes the standard assembly honoring `finRoot`, `arms`, `finBeat` and `colors`. No overlap depth, placement, mass or clearance is computed locally; Geometry, Kinematics and Compiler evaluate the shapes, joints, bends, symmetries, mass and findings.

Radial limbs and limb chains use symbolic `AutoMovieArchetypeMeasure.cos`/`sin` and product/share expressions; `src/internal/templates/aquatic/animal-parts/declareSquidBuildPart.ts` contains no host `Math` calls.

- satisfied: true
