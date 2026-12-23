# src/models/props/instrument/AutoMovieArchetypeStylus.ts#AutoMovieArchetypeStylus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A tablet pen lies along +Z as an eraser, a barrel, a conical nose and a side button that sinks by its travel. Tip and eraser are contact places and leave no mark.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, diameter, button travel and mass are drawn from recorded bands or given, and the author states the layout along the barrel. The compiler closes the barrel between eraser and nose, and a relation keeps the side button on it. One constraint in `createStylusArchetype.ts`, that a pressed button does not sink below the barrel, is particular to this model and leaves when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeStylus.test.ts` keeps the author's layout under any seed and names every missing layout measure at once. The stylus cases press the button to its stop beside an unmoved grasp and refuse a button on the nose or on the eraser. The finger's place sinks with the button. The refusals now come from a relation and have not run since.

- satisfied: false
