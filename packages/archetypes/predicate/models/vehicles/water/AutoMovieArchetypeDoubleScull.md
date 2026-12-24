# src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two scullers each have a seat sliding on rails, two footplates on a bar and a pair of sculls. A scull sweeps with the closed lock it lies in, dips inside it and feathers its blade. The flat blades and the two stays of each rigger are stated. The hull gear hands both rowers' oars to the rowing motion.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The read shell and scull fill four sizes and authored references the others, each of which an author may state. The mass is a declared sum of the shell and four sculls, solved for the shell when the whole is stated. The compiler turns the left scull until its handle crosses over the right one and casts the boards and foot bars to the hull's sides. One sculler's station is declared once and placed twice.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the gap of the crossing sculls, the footplates' gap to the hull and the heels under the seat, turn a scull in its lock in a shell of stated sizes, and report handles that cross too close. Unit tests sample the waterline and read two rowers with two oars each from the running gear. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
