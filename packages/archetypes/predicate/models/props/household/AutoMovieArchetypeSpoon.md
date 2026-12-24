# src/models/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The spoon is a round handle with a hollow bowl, the lower half of an ellipsoid with a wall, whose rim lies at the handle's middle and opens toward +Z. The compiler keeps the hollow open in its solids and shares the steel's weight by volume.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The bowl is placed so that its rim ends at the length given, by one subtraction. Where the author states no more than the bowl's length, the bowl is round, a fifth as deep as it is long and 2 mm thick, and the hand holds up to 12 cm; these are authored and each has a parameter. Food in the spoon is not part of the model.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSpoon.test.ts` ends the rim at the authored length and faces the contact along +Z over the middle of the bowl. It crosses a round bowl and an oval one of an author's sizes and meets one floor from above and two walls from the side, and reports a bowl no deeper than its wall. A tableware case measures 15 cm, and another reports a bowl as long as the whole spoon. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
