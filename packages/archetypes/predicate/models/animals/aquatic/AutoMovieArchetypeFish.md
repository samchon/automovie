# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The author gives a width and a depth at each section, and one link stands between two sections, so any number of sections makes a fish. Each link after the first has a hinge. A total length that is left out is drawn by the compiler from the trout's band; an author's own fish leaves the band by `sizes: "specimen"`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Full sizes are halved, and the body's axis is half the greatest depth above the floor. The link length and the tail's run are expressions the compiler evaluates. The hinge range, the dorsal fin's link and peak, the pectoral root and the colours are parameters of `build`. The FishBase relation of length and mass is only named, and only for the trout without a stated mass; another fish without a mass is reported.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The wildlife cases place each hinge of the trout, weigh it by the published relation, build a fish of five sections with the author's mass and report a specimen without one. `AutoMovieArchetypeFish.test.ts` and `animalAndAircraftModels.test.ts` check the drawn length and the hinge ends. The new cases have not run. Repair: run them in CI.

- satisfied: false
