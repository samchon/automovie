# src/templates/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareTightropePart.ts#declareTightropePart`, which composes `@automovie/interface`, public primitives and the owned `src/internal/templates/gym-apparatus/` helpers. Authored height, span, radii, overhang, sag, mass, material and colors pass through `declareStandingBodies` into post, wire and line declarations without local solving, tolerance checks, randomness or repairs. Geometry, Physics and Compiler own shape evaluation, sag line behavior, mass and findings.

- satisfied: true
