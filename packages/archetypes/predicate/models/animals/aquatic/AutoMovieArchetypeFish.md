# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The low and high forms share the measured sections, tail spread and fin hinges. The default form uses the low surfaces. In high detail each link shares its rounded outline with the next at their hinge.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each pectoral root uses a cast to the side of the gill section at the stated depth. The compiler places both the fin and its hinge there. The leading ray sweeps forward by at most one blade width, bounded by the head length. The tail's lower lobe reaches at most to the belly and the upper one takes the rest of the spread.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/fish-geometry/declareFish.test.ts` checks section dimensions, tail spread, fin area and floor clearance. It measures contact at each root and the exposed share of each pectoral beside the bending flank in both modes. The shared checks cover poses, sites, mass properties, solids, closed outward meshes and deterministic compilation. See also `src/executable/cases/animalAndAircraftModels.test.ts`, `src/executable/cases/wildlifeCases.ts`, `src/models/animals/aquatic/AutoMovieArchetypeFish.test.ts`.

- satisfied: true
