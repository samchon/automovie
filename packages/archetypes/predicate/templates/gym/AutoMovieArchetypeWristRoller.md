# src/templates/gym/AutoMovieArchetypeWristRoller.ts#AutoMovieArchetypeWristRoller.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareWristRollerPart.ts#declareWristRollerPart`, which composes `@automovie/interface`, public primitives and owned helpers under `src/internal/templates/gym-apparatus/`. Authored length, diameters, hand/core/strap dimensions, mass, material and colors are passed to bar, roller, strap and joint declarations together with their public ports and sites; no winding kinematics, clearance, mass or fit is solved locally. Geometry, Kinematics and Compiler evaluate the emitted declaration and findings.

- satisfied: true
