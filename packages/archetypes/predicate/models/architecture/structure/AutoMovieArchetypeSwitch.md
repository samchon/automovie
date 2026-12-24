# src/models/architecture/structure/AutoMovieArchetypeSwitch.ts#AutoMovieArchetypeSwitch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A plate on the wall, open behind its control, carries a rocker that tilts about its middle or a round button that goes straight in. The rocker is declared level, midway between its two positions. The mounting height is drawn from the accessible reach, and a call button may not be smaller than the standard allows. A joint whose spring snaps the rocker to an end of its travel is missing in the compiler; the `@todo` in `mounted-fixtures/declareRockerSwitch.ts` marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every size is the author's, except the banded height. The wall belongs to the room and is no part of this model, so rows over the sizes keep a pressed button and a tilted rocker off it. The rocker's row reads a projection that the compiler makes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The switch cases press the button by its travel, tilt the rocker either way and find that end in and the other out, and keep both off the wall. They report a press beyond the travel, a travel or tilt into the wall, a button below its plate or not round and a rocker mounted out of reach. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
