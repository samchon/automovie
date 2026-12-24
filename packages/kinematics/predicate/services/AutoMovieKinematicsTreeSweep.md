# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The rig gives the tree, the frames and axes of its joints and the masses of its links. The pose gives the place, the values and the speeds. Nothing else decides the result. `sweepTree`, `sweepFrames`, `sweepMass` and `writeDerivative` read links, coordinates and axes by number, and the quaternion functions of geometry read numbers alone. A name is read only to find the mass of a link and to say which one is missing.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is the pass from parent to child with one column for each freedom, and the inward sums of mass, first moment and inertia, of Pinocchio b4a22836a550 (BSD-2-Clause): `kinematics.hxx`, `jacobian.hxx`, `center-of-mass.hxx` and `centroidal.hxx`, which were read. The columns of a ball come from the left Jacobian of its swing, after mink b47eee4e5b30 (Apache-2.0), `so3.py`, which was read as well.

The one constant is the switch of that Jacobian to its series below a squared angle of 0.01 rad², from the same file. It has no length in it and holds for every size. Values are taken as they are, and no limit ends the work. At half a turn of swing the three columns of a ball lose one direction, because its twist has no meaning there. The columns stay finite and exact.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsTreeSweep.test.ts` reads a two-legged and a four-legged body, an excavator, and a lamp with a slide, a turn and a ball. It compares places with sums by hand, and derivatives of places, attitudes and the common mass with differences of frames, for a ball at swings from 0 to 178 degrees in four directions. It compares velocities with differences over time, the angular momentum with the sum over the links from their own centres and inertias, and with that of a box by its formula. Links that nobody reads are shown to change no bit of the others.

Three requests are refused. Velocities without the speeds of the pose have no value. A body with a link of unknown mass, and one that weighs nothing, have no centre of mass.

- satisfied: true
