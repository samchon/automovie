# src/models/architecture/structure/AutoMovieArchetypeLampPost.ts#AutoMovieArchetypeLampPost.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Base, shaft and luminaire are three cylinders joined end to end, with a bar along the shaft for a hand. The published post and luminaire give the sizes, and the author gives the base's height and the whole mass.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shaft is the mounting height less the base's height, stated once and used for both the cylinder and the bar on it. The real shaft tapers. This one keeps its butt diameter all the way, and the declaration does not say otherwise.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A street test reads the luminaire and base back at their published sizes. The sweep refuses any other mounting height than the catalogued one by the dimension's name.

- satisfied: true
