# src/models/props/equipment/AutoMovieArchetypeHairClip.ts#AutoMovieArchetypeHairClip.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Three kinds are declared: a bobby pin bent from one wire, a headband on its two tips and a claw clip whose two jaws turn on one hinge, the second following the first by a declared ratio. Two relations keep the squeezed wings and the passing teeth apart. The spring that shuts the claw has no field on a joint, in `createClawClip.ts`, and a curved bar cannot bend, so the pin in `createBobbyPin.ts` and the band in `createHeadband.ts` stay rigid. A `@todo` stands at each of the three. The repair is a joint with a spring's force and a bend along a curve.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every kind's sizes are the author's. The clip's ring of teeth, the width and spread of its wings and the depth of a pin's crimps follow by a stated share only where they are left out. Three teeth pass between two at even fifths of the hinge, a pin has its crimps between a third and three quarters of its length, and a band closes twenty degrees below its widest place. Rows only order the heights of one clip and the widths of one pin.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Closed teeth of the two jaws pass beside each other under the middle, squeezed wings leave that middle free, and the jaw refuses to open past its stop. Wings that would turn through each other are refused for two clips of different proportions, and so are teeth that meet and a pin crimped shut. A second clip, pin and band stand at an author's own sizes. Those three and the refusals by relation are written and not run.

- satisfied: false
