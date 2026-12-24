# src/models/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Four boards stand round a lid and a bottom, so the box is hollow and its weight lies in the wood. It rests on the floor and its top is jumped onto. The author gives the three sizes, the weight and, if they like, the thickness of the boards.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A panel is as wide as the box less two boards. Boards of three quarters of an inch are the authored figure in `src/internal/training-apparatus/createPlyoBoxArchetype.ts` for an author who states none. A constraint names boards that would fill the box.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit tests build a gym's box and a low wide step at an author's own sizes, set the lid and the bottom one board thick between the sides, and find a box of thin boards harder to turn than one of thick. They report boards that fill the box. The training cases report a box without a height. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
