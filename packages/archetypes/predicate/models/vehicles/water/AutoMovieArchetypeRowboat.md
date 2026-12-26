# src/models/vehicles/water/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `model`. Setting `detail` to `"high"` rounds the outside of each plank between the keel and the gunwale. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rowboat forwards its catalogue measurements to `createBoatArchetype`. Its fixed rowing thwart, stepped locks and feathering axes stay on the original boat while `declareBoat` draws the sides from the same stations.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/water/AutoMovieArchetypeBoat.test.ts` passes the same catalogue measurements to the rowboat and shared boat producers at both detail levels and by default. It compares the posed solids and sites at 45 and 90 degrees of left oar feathering and checks the finding for a negative draft.

- satisfied: true
