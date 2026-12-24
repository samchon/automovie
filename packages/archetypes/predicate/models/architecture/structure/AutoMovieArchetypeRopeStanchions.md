# src/models/architecture/structure/AutoMovieArchetypeRopeStanchions.ts#AutoMovieArchetypeRopeStanchions.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two posts stand on round bases and hold a rope between them, with a grip on each post and on the rope. The rope is straight or hangs down as far as its author says. In `mounted-fixtures/declareRopeStanchions.ts` it is made of stiff bars and has no hook; a hanging line that the compiler settles between its ends and a hand replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Halves of the length place the posts, and the rope's ends lie half its own thickness under their tops. The points of a hanging rope are fixed shares of the stated sag. Relations keep each post on its base, the bases apart and the rope off them, and a row keeps the rope over the ground. All sizes are authored measurements.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `fixtureModels.test.ts` stands each post on its base, grips it at mid height and hangs a straight rope level with the post tops and a slack one down to its author's sag. It reports a rope on the ground or in a base, bases that meet and a post wider than its base. The new tests have not run in CI.

- satisfied: false
