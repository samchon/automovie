# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves, the stored states of loose parts, the relations with their leads, the seconds of the schedule, the movements of the common masses and the given impacts decide what is written. `writeStagedMotion.ts` calls one step after the other: what lies before the asked end, coverage of the time, stored states, relations and instants, coordinates, placements, orders, events, seams, loads and the digest. Ids enter only as names in findings, in the addresses of events and in their order inside one second. No step knows an act, a body or what a link is for.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Equal lists of times are one array, by Cocos Engine, `keys-shared-curves.ts`, named at `CurveList`, without its tolerance between times.
- The sign of a quaternion follows from the one before it, by Drake, `piecewise_quaternion.cc`, named at `joinCurves`.
- A run of equal values is stored once, by ozz-animation, `decimate.h`, named at `joinCurves`, with the tolerance 0.
- A stated share goes through its keys in the cubics of `boundKeys.ts`, which the measures of a statement read too.
- A load is a power series with exponentials in the world, and its curves are cubics in the axes of a frame that turns. `fitCubics.ts` lays them through values and exact rates at the ends of each piece. It compares them at a quarter, the middle and three quarters, and halves a piece that is too coarse. This is a rule of interpolation and no published algorithm.
- The digest covers the canonical text of all members. A typed array stands in it as its type, its count of bytes and the digest of its bytes, and a rig as its own digest.

`checkSeams.ts` has two constants, and each states its origin. `ROUNDING` is 2^-30 of a value and holds for places up to 10^5 m, and for lengths below 1 m it counts as for 1 m. `DIVIDED` is 64 units in the last place of a value for each second of the shorter piece. `listLoadParts.ts` takes the end of a record and the begin of the next for one second when they differ by less than 2^-30 of it, and of 1 s below that.

The tolerances of a load are derived in `listLoadParts.ts` and are no constants. A force may be wrong by `2 m d / T^2`, which moves the mass `m` by the tolerance `d` of the staging in the length `T` of its phase. A moment may be wrong by this force at the greatest distance of the load from the centre of mass.

One limit ends a work: a piece is halved ten times at most. One that is still too coarse then stays as it is, because a load is reported and moves nothing. The answer does not tell of it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionWriting.test.ts` writes drawn movements of a person, an excavator, a horse and a slab, cut into one to four entries, and finds each piece again to the last bit. Further tests vary what rests, equal curves, signs of quaternions, random forests of holders over three spans of time, jumps with and without an event, a movement that begins or ends inside the time, a box that strikes between two pictures, two machines that hand over a beam, bodies that come and go, one pose without length, and all names. An excavator lowers a crate onto a truck that drives off, and the crate stays where it lies.

A movement of 30 passes is stored once, and one that jumps in each pass needs an event at each of these seconds to the last bit. Twenty drawn motions of a machine that carries a horse, of a plate that changes its holder and of a guest are ended at six seconds each and have the values of the whole motion up to there. The load of a mass at rest is turned back from the axes of a turning body, stated on either side, and one that grows exponentially is met in 0.4 s and in 2 s. In a gap a body keeps the place where it was, of two movements at one time the first one counts, and of two bodies that hold each other the second is placed in the world. The points of a cloth and a cord are kept, a relation begins on the cloth and at a frame that stayed, and a stated share goes through its keys over a change of the phase.

Each fault is told, and the motion beside it is played at four seconds with finite places of all links: a gap, an overlap, a missing root, a foreign holder, a ring of holders, an unknown body or relation, a jump, an impact inside a piece, an end outside the staging, loose parts without states or with two, and a share whose keys never come.

Unproven: the tests of what is played beside a fault, of a movement that ends inside the time, repeated curves, earlier ends, loads, loose parts, stayed frames and stated shares were never run. Those that write whole stagings were not run since the reading and the cut of phases have bodies. Repair: run the file.

- satisfied: false
