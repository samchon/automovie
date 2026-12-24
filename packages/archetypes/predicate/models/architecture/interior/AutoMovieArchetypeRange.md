# src/models/architecture/interior/AutoMovieArchetypeRange.ts#AutoMovieArchetypeRange.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hob stands on a hollow oven with a rack, and the oven's door drops on a hinge at its lower edge with its bar. A knob on the fascia turns for each cooking zone, and each zone is a place for a pan. The slit over the door is a width the author gives in `cabinet-and-appliance/RANGE_BUILD.ts`; no compiler check reads the clearance over the door's whole travel, and that check replaces the authored gap.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Plinth, fascia, walls, door, handle, knobs, rack and the list of zones are inputs with a default. The oven's room and door are what they leave of the author's height, width and depth, and zones and knobs stand at stated shares.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases keep the zones inside the hob, drop the oven door level before a free oven, hold it off the fascia where its inner edge stands highest and report it past its stop. One knob is turned while its neighbour stays, and a narrow range of two zones is built at an author's own sizes. A unit test sets every zone at the hob's height. These tests have not run since the source changed.

- satisfied: false
