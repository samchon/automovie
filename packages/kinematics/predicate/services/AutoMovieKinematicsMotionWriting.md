# src/services/AutoMovieKinematicsMotionWriting.ts#AutoMovieKinematicsMotionWriting.write

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves, the relations with their leads, the seconds of the schedule and the given impacts decide what is written. `writeStagedMotion.ts` calls one step after the other: coverage of the time, relations and instants, coordinates, placements, orders, events, seams and the digest. Ids enter only as names in findings, in the addresses of events and in their order inside one second. No step knows an act, a body or what a link is for.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Equal lists of times are one array, by Cocos Engine, `keys-shared-curves.ts`, named at `CurveList`, without its tolerance between times.
- The sign of a quaternion follows from the one before it, by Drake, `piecewise_quaternion.cc`, named at `joinCurves`.
- A run of equal values is stored once, by ozz-animation, `decimate.h`, named at `joinCurves`, with the tolerance 0.
- The digest covers the canonical text of all members. A typed array stands in it as its type, its count of bytes and the digest of its bytes, and a rig as its own digest.

`checkSeams.ts` has two constants, and each states its origin. `ROUNDING` is 2^-30 of a value and holds for places up to 10^5 m, and for lengths below 1 m it counts as for 1 m. `DIVIDED` is 64 units in the last place of a value for each second of the shorter piece. No step has a limit that could end its work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionWriting.test.ts` writes drawn movements of a person, an excavator, a horse and a slab, cut into one to four entries, and finds each piece again to the last bit. Further tests vary what rests, equal curves, signs of quaternions, random forests of holders over three spans of time, jumps with and without an event, a box that strikes between two pictures, two machines that hand over a beam, bodies that come and go, one pose without length, and all names. An excavator lowers a crate onto a truck that drives off, and the crate stays where it lies. Each refusal is shown with the fault that causes it: a gap, an overlap, a missing root, a foreign holder, an unknown body, a jump and an impact inside a piece.

Unproven: a motion that ends earlier, stored states of loose parts, curves that repeat, a stated curve of a share, and the place of a relation whose first frame is on a loose part or made by a rule are refused as unsupported. The loads of relations have the number -1. Four tests over whole stagings need `AutoMovieKinematicsStagingReading.read` and `AutoMovieKinematicsPhaseCut.cut`, whose bodies are missing. Repair: write the parts that carry a `@todo` in `checkWriting.ts`, `writeLead.ts`, `writeRelations.ts` and `placeEvents.ts`, and run those tests once both bodies exist.

- satisfied: false
