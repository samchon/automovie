# src/templates/architecture/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/AutoMovieArchetypeElevator/declareElevatorPart.ts#declareElevatorPart`, which composes public primitives only. The car body and sliding leaf are `AutoMovieArchetypeBlock.part` declarations fixed with `AutoMovieArchetypePart.fixed`; entrance, interior, call and rear passage contacts are `AutoMovieArchetypeContact` openings and patches using `AutoMovieArchetypeLocalFrame` projections. Authored measures, symbolic expressions and invalid values pass straight to those declarations without local solving, fitting, tolerance, randomness or repair. The geometry, mass and compiler owners evaluate the emitted part declaration, joins and exports. `src/templates/architecture/AutoMovieArchetypeElevator.test.ts` covers structural capabilities, symbolic preservation, faulty value preservation and mirrored use; execution and independent review remain unverified here.

- satisfied: true