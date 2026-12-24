# src/models/props/equipment/AutoMovieArchetypeCameraStand.ts#AutoMovieArchetypeCameraStand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Three legs repeated round a sleeve, a column, a sprung clamp and, on one kind, a ring light stand by the author's sizes of the legs, column, clamp, knob and ring. The column's slider, the pan knob, the tilt hinge, the clamp and the switch are declared joints whose poses the compiler works out. Each leg folds on a hinge at the hub and its lower section slides up into it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The head, the ring, the clamp and its post each hold to the part below them, so no height up the column is added by hand. Sleeve, bore, post, knob and the legs' sections, pivots and fold are inputs of the build with authored defaults. A relation keeps the clamp clear of the ring, shut and open. Four constraints in `createCameraStandArchetype.ts` keep room on the sleeve for grip and switch, the raised column in its sleeve, the pressed switch proud and the feet beyond the pivots by sums that are particular to this model. They leave when a general check reports the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The column keeps its overlap at rest and loses only its travel when raised, the jaws hold a phone's width and widen by theirs, and the lens looks through the ring's middle. The reference clamp stays 3 cm inside the ring when open. A sleeve without room for its switch, a column pulled out of its sleeve, a clamp opened through the ring and a ring on the plain tripod are each reported. A table tripod and a small ring light of other sizes and builds are measured, the legs are folded and pushed in, and a clamp as wide as the ring is reported. These cases in `cameraStandCases.ts` have not run yet.

- satisfied: false
