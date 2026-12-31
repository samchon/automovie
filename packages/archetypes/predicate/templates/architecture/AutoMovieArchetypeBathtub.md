# src/templates/architecture/AutoMovieArchetypeBathtub.ts#AutoMovieArchetypeBathtub.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeBathtub/declareBathtubPart.ts#declareBathtubPart`, which composes public primitives only. The tub body is a shared-material `AutoMovieArchetypeBlock.part` leaf whose rim, apron, well floor, seat and end-wall contacts are authored with `AutoMovieArchetypeContact` and `AutoMovieArchetypeLocalFrame` bound projections. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeBathtub.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true