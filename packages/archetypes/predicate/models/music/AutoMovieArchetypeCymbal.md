# src/models/music/AutoMovieArchetypeCymbal.ts#AutoMovieArchetypeCymbal.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Plate, bell, felt and tripod are declared with a hinge on the felt and two places to strike. Nothing here swings or sounds. The plate is a flat disc where a real cymbal is bowed, and it rocks about one axis where a real one rocks about every level one. Repair: shape the plate in `createCymbal.ts` as a bowed shell and give the hinge a second axis.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each size, the felt's radius included, is an input, and the documentation of the input names what stands where the author leaves it out. Mast and felt end on the parts they bear on.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Two cases in `instrumentCases.ts` build this owner's cymbal and an author's wider one, and the instrument test holds it equal to the older `createCymbal`. That comparison has not run. Repair: read it in the next CI run.

- satisfied: false
