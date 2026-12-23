# src/models/architecture/building/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two leaves are declared above an authored floor gap, each on its own hinge that swings both ways, with a push face apiece and the passage between the jambs. In `building-openings/declareSaloonDoor.ts` no leaf falls shut by itself, because the engine cannot turn a joint back by a spring or a weight; a rest angle with its torque on both joints replaces the motion that closes them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A leaf is half the opening wide less the stated play at the jamb and at the middle, and the passage is as tall as gap and leaf together. The opening is one of the maker's or the author's own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `openingModels.test.ts` hangs 3/4 inch leaves for each maker's opening and swings them 125 degrees either way. The opening case reaches a quarter-turned leaf its width into the lane and keeps it off its jamb, and another builds taller leaves at an author's own sizes. These tests have not run since the source changed.

- satisfied: false
