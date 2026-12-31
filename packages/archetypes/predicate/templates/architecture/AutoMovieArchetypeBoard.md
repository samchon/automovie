# src/templates/architecture/AutoMovieArchetypeBoard.ts#AutoMovieArchetypeBoard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeBoard/declareBoardPart.ts#declareBoardPart`, which composes public primitives only. The board panel is declared by `AutoMovieArchetypePlate.part` from a public `AutoMovieArchetypeOutline.rectangle`, with face and top contacts built by `AutoMovieArchetypeContact` and projected by `AutoMovieArchetypeLocalFrame`. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeBoard.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true