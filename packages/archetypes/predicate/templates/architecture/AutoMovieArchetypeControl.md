# src/templates/architecture/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeControl/declareControlPart.ts#declareControlPart`, which composes public primitives only. The panel and turned knob are declared by `AutoMovieArchetypeBlock.part` and `AutoMovieArchetypeTurned.solid` with shared allocated matter and fixed through `AutoMovieArchetypePart.fixed`; knob, shaft and dial contacts use `AutoMovieArchetypeContact.point` and `AutoMovieArchetypeLocalFrame` bounds projection. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeControl.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true