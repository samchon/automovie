# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.place

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The kind of the frame and the numbers in its rule decide the place. `placeFrames`, `placeFrame`, `placeMass`, `placeBetween` and `placeAimed` read links by number, transforms, weights, directions and the masses that the sweep gives. A relation is read for who gives a place to whom. The id of a body is read only to name it in a finding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A frame on a link moves as a point of a rigid body. The mean attitude is the chordal mean on rotations, `averageRotationsChordal` in geometry, which names its source. The turning speed of that mean, of an aimed frame and of one that stays upright are derived here, because no source was found that states them. Each follows from the condition that defines the attitude, stands beside its code, and is compared with differences over time.

Each kind of frame states one linear rule. It gives the velocity here and the change with each freedom for a solve, so both agree by construction.

The one constant is a millionth: an aim nearer to straight backwards, or to the direction that stays upright, takes an assumed turn with a warning, because its attitude would turn a million times as fast as its target. It is a sine and no length. A frame that is laid onto a surface along a line is refused as `unsupported`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`placeFrames.test.ts` moves an excavator, a four-legged body and a lamp with a slide and a ball at once, and compares the velocity of each kind of frame with the difference of its places over time, nested ones included. It shows that an aimed axis meets its target, that no other turn keeps the upright axis nearer, that no other attitude nearby is nearer to the members of a mean, and that a common mass takes in what is carried and not what carries. `AutoMovieKinematicsFrameReading.test.ts` places the middle of two sites on three rigs.

Seven frames whose rule names no single attitude are placed with the assumed one, alone and inside another frame, and each is told once: an aim at its own origin, straight backwards or along its upright direction, and a mean of opposite attitudes. Five frames without a place are told by their number: on a body that is absent, on a mass that is not known, and places of another moment, of the bases or of a loose part that were not given.

- satisfied: true
