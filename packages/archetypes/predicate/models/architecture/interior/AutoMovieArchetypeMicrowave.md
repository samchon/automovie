# src/models/architecture/interior/AutoMovieArchetypeMicrowave.ts#AutoMovieArchetypeMicrowave.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Boxes enclose a real cavity beside a control panel, and a door hinges on the left as seen from in front of it and opens to its authored stop. The cavity's floor and the roof are places to set things on. How much room the door needs beside the panel is a width the author gives in `cabinet-and-appliance/MICROWAVE_BUILD.ts`; no compiler check reads the clearance over the door's whole travel, and that check replaces the authored gap.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The maker gives outer and cavity sizes; floor, side, door, gap and opening are inputs with a default. Roof, back and panel are what those leave of the height, depth and width.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases open the door square and see it stand out by its width before a free cavity, hold it off the panel at the angle where its inner edge reaches farthest, and report it past its stop. A second microwave is built at an author's own sizes and opening, and one without its cavity is reported. These tests have not run since the source changed.

- satisfied: false
