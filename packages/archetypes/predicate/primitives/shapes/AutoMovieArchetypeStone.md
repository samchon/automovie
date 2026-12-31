# src/primitives/shapes/AutoMovieArchetypeStone.ts#AutoMovieArchetypeStone.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` delegates once to `src/internal/primitives/stone/declareStonePart.ts#declareStonePart`. The helper imports only the interface and the public Stone namespace type. It maps the authored diameter, optional height/breadth/corners and seed unchanged into the Interface `stone` shape, builds one leaf with the authored matter/drawing and a static `base` port at the flat bottom, and performs no measurement, random draw, rounding, validation or correction. Geometry owns seeded stone corners, hull construction, bounds and mass through `stoneForm`; the compiler owns binding and reports faulty values at their authored paths.

`src/primitives/shapes/stone.test.ts#stone part places a faceted solid on its flat base`, `#stone part binds symbolic dimension and count inputs`, `#stone part compiles in mirrored and rotated occurrences`, and `#stone faulty height and corner count pass unchanged to ordered findings` are the written valid, symbolic, mirrored/rotated and faulty cases. They have not been executed in this review.

- satisfied: true
