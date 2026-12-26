# src/models/animals/wildlife/AutoMovieArchetypeBird.ts#AutoMovieArchetypeBird.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The default and low wings share the same folding envelope. With `detail: "high"` the bill tapers along its strut. The arched feather sections have flat faces in a common plane through the wrist.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The primary feathers share the arm's available reach after allowing for the shoulder's height above the belly. The compiler evaluates the bound measurements and lofts the sections. An arm that falls short of the design clearance keeps its stated chord. The draw reports the shortfall when full fold and downstroke travel are present.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/bird-geometry/declareBird.test.ts` measures the gap between moving surfaces and projects the drawn wings onto their plane normal at both ends of the span range. It also checks the solid and drawn body clearances. `src/models/animals/wildlife/AutoMovieArchetypeBird.test.ts` compares span, travel, mass, solids and closed outward meshes. See also `src/executable/cases/birdModel.test.ts`.

- satisfied: true
