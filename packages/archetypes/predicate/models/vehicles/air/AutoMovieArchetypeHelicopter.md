# src/models/vehicles/air/AutoMovieArchetypeHelicopter.ts#AutoMovieArchetypeHelicopter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hollow cabin with four doors, four seats, a cyclic, two collective levers and two pairs of pedals stands before a solid engine bay, a hollow tail boom and a fin, over two skids. The tail rotor follows the main one, and each blade turns about its length with the collective or the pedals. In `declareHelicopterBlades` the cyclic turns no blade, for a joint cannot follow the sum of two others over the rotor's own angle; such a coupling repairs it. The blades do not droop at rest.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The tail rotor's place follows from the overall length, which runs from one disc's rim to the other's. Every proportion of the hull is a share that the author states, and every size of the cabin stands in `BUILD`. Relations state that seats, pedals and controls keep clear of what stands round them, and the compiler checks them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The helicopter cases top the rotor hub at 3.28 m, find both axes upright and across and the front seats abreast, build a specimen with three blades, raise the collective and see a blade turn by its whole pitch, and report a specimen without a rotor and skids without a radius. A unit test checks that each blade reaches the rim of its disc and that the discs together span 11.66 m. In `helicopterCases.ts` and `animalAndAircraftModels.test.ts` these have not run since the source changed; a run in CI repairs it.

- satisfied: false
