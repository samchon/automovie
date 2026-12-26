# src/models/vehicles/water/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `model` and `layup`. Setting `detail` to `"high"` rounds the outside of each plank between the keel and the gunwale. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`AutoMovieArchetypeCanoe.create` selects the canoe form in `createBoatArchetype` and forwards the layup and seat height. The plank drawings use that hull's beam and end heights. Neither seat is repositioned for the drawing.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/water/AutoMovieArchetypeBoat.test.ts` compares the standalone canoe with the canoe form at both detail levels and with detail omitted. It also changes the layup of a Prospector 16 and checks the mass difference and the finding for a negative seat height.

- satisfied: true
