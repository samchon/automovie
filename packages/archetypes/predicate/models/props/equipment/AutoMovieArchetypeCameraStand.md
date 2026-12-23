# src/models/props/equipment/AutoMovieArchetypeCameraStand.ts#AutoMovieArchetypeCameraStand.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Three legs repeated round a sleeve, a column, a sprung clamp and, on one kind, a ring light stand by the author's sizes of the legs, column, clamp, knob and ring. The column's slider, the pan knob, the tilt hinge, the clamp and the switch are declared joints whose poses the compiler works out.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Heights up the column are sums of the measures that make them. `createCameraStandArchetype.ts` fixes, as shares no author can set, the sleeve's radius at 0.6 and its bore at 0.52 of the column's diameter, the ring's clamp post at 0.25 of it and the knob's thickness at 0.3 of its own diameter. The repair is an input for each that differs between stands. Nothing in `createCameraStandArchetype.ts` states that the raised column stays in its sleeve, that the pressed switch stays proud or that the open clamp stays inside the ring, so a clamp as wide as the ring is accepted and passes through it. The repair for that is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The column keeps its overlap at rest and loses only its travel when raised, the jaws hold a phone's width and widen by theirs, and the lens looks through the ring's middle. The reference clamp stays 3 cm inside the ring when open. A ring on the plain tripod and a ring light without its ring are refused.

- satisfied: true
