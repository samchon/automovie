# src/models/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The kind picks one of three families, the round ball, the oval ball or the puck, and that family makes the declaration. Shape, mass and rebound data all come from there.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Nothing is computed while choosing: the parameters and the seed go through as they were given. A kind therefore reports exactly what its own family reports, such as a wall on a puck.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test compares each kind with its own family at the same seed and reports a banded dimension at twice its largest value. A named case stands a dispatched basketball with its top one diameter up and its grip at the centre. These tests have not run since the source changed.

- satisfied: false
