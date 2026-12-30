# src/models/garment/AutoMovieArchetypeGarmentFabric.ts#AutoMovieArchetypeGarmentFabric.declare

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The six specimens supply measured areal density. Thickness and linear cloth coefficients are replaceable estimates.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only the compiler weighs the panels.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-fabric/declareFabric.ts` starts from the requested specimen and replaces the stated properties on a new object. In `src/models/garment/AutoMovieArchetypeGarmentFabric.test.ts#keeps the measured yarn and bend properties on one ply without changing its source preset`, the panel retained the custom warp, weft, shear, bending, damping, friction and thickness. Its 0.02 square metre swatch weighed 3.8 g. Declaring interlock again recovered the original specimen. The two-ply case measured the mass of all six presets and retained zero friction and damping.

Both cases passed locally at `018df2b6652` with working changes. Archetypes still needs the full suite to verify fabric use by the other cuts.

- satisfied: false
