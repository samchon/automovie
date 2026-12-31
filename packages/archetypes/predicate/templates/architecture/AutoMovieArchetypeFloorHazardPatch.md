# src/templates/architecture/AutoMovieArchetypeFloorHazardPatch.ts#AutoMovieArchetypeFloorHazardPatch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeFloorHazardPatch/declareFloorHazardPatchPart.ts#declareFloorHazardPatchPart`, which composes public primitives only. The patch is a rounded `AutoMovieArchetypePlate.part` from `AutoMovieArchetypeOutline.rectangle` with authored width, height, corner and thickness; perimeter, center, grip and fold contacts are `AutoMovieArchetypeContact` sites using `AutoMovieArchetypeLocalFrame` projections. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeFloorHazardPatch.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true