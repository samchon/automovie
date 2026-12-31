# src/templates/architecture/AutoMovieArchetypeOverheadBin.ts#AutoMovieArchetypeOverheadBin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeOverheadBin/declareOverheadBinPart.ts#declareOverheadBinPart`, which composes public primitives only. The shell and door are `AutoMovieArchetypeBlock.part` leaves fixed by `AutoMovieArchetypePart.fixed`; door hinge, latch, mouth and inside contacts use matching `AutoMovieArchetypeLocalFrame` frames and bounds projections through `AutoMovieArchetypeContact`. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeOverheadBin.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true