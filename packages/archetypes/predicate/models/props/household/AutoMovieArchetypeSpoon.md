# src/models/props/household/AutoMovieArchetypeSpoon.ts#AutoMovieArchetypeSpoon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The spoon's bowl is a flat round disc, 2 mm thick, on a round handle. Nothing is hollowed out; the contact on its +Z face stands for the hollow.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The disc is placed so that its rim ends at the length given, by one subtraction. Food in the spoon is not part of the model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSpoon.test.ts` ends the rim at the authored length and faces the contact along +Z over the middle of the bowl. A tableware case measures 15 cm, and another refuses a bowl as long as the whole spoon.

- satisfied: true
