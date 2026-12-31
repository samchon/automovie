# src/templates/architecture/AutoMovieArchetypeBollard.ts#AutoMovieArchetypeBollard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeBollard/declareBollardPart.ts#declareBollardPart`, which composes public primitives only. The pipe shaft is a public `AutoMovieArchetypeTurned.solid` declaration with stations, grip and `0.5 * diameter` and `0.5 * height` expressions built by public `AutoMovieArchetypeMeasure.product`; the top contact uses `AutoMovieArchetypeContact.top` and `AutoMovieArchetypeLocalFrame` bounds projection. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeBollard.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true