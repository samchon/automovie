# src/models/props/equipment/AutoMovieArchetypeCameraStand.ts#AutoMovieArchetypeCameraStand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Three legs repeated round a sleeve, a column, a sprung clamp and, on one kind, a ring light stand by the author's sizes of the legs, column, clamp, knob and ring. The column's slider, the pan knob, the tilt hinge, the clamp and the switch are declared joints whose poses the compiler works out. The legs in `camera-stand/createCameraStandArchetype.ts` are fixed to the hub and neither spread, fold nor draw out; a hinge and a slider on each leg replace the fixed parts.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Heights up the column are sums of the measures that make them. `createCameraStandArchetype.ts` fixes, as shares no author can set, the sleeve's radius at 0.6 and its bore at 0.52 of the column's diameter, the ring's clamp post at 0.25 of it and the knob's thickness at 0.3 of its own diameter. The repair is an input for each that differs between stands. Four constraints state by sums of sizes that the grip and switch have room on the sleeve, that the raised column stays in it, that the pressed switch stays proud and that the open clamp stays inside the ring, because a declaration cannot yet state that parts stay clear of or inside one another. The sum for the clamp sees only its height: a clamp as wide as the ring is accepted and passes through it. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The column keeps its overlap at rest and loses only its travel when raised, the jaws hold a phone's width and widen by theirs, and the lens looks through the ring's middle. The reference clamp stays 3 cm inside the ring when open. A sleeve without room for its switch, a column pulled out of its sleeve, a clamp opened through the ring and a ring on the plain tripod are each refused. Each kind is accepted at one size in `cameraStandCases.ts`; a second size of each closes the gap.

- satisfied: false
