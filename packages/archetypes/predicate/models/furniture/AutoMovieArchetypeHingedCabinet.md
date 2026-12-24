# src/models/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The kind chooses a wardrobe with two doors or a hollow locker with one. Every door is a leaf on the case's outer edge with a hinge and an upright pull, all from one declaration. A wardrobe swings as far as its author or its hinge's model says, a locker as far as its author says. The compiler turns the doors and checks that the pulls stay on their leaves.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Both kinds share the storage draw, and the doors halve the wardrobe's width. The hat shelf stands where the author puts it, 48 inches up until then. Boards, leaves, legs and pulls are dimensions with a reference for each kind.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The locker cases read the width, depth and height of each named model on its legs, the door from the legs' top and the hat shelf over them. The storage cases open both kinds, build each at an author's own sizes and swing, and report a pull above its door, a shelf above the roof and another kind's sizes. These have not run since the source changed.

- satisfied: false
