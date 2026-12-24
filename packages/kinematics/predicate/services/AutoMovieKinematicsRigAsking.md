# src/services/AutoMovieKinematicsRigAsking.ts#AutoMovieKinematicsRigAsking.ask

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function is given a rig, relations between its own ids, ranges for coordinates and a number of poses. `packages/kinematics/src/internal/rig-asking/` finds the coordinates between two links by the tree and by the couplings that tie them, and branches only on what a coordinate is (turn, slide, swing, twist, channel), on the kind of a coupling, on the kind of a relation and on the kind of a surface. No file of it names an action, a body or a part of one. A test gives the same rig other ids and compares the worst pose, what is missing and the proven range.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is the proof over a box of parameters that `AutoMoviePhysicsClearanceProof.prove` states with its sources: distances at poses, and between them a bound of how far any point can move. The parts below are derivations of our own.

- `varyLinks.ts` gives the proof the metres and radians of each joint. `spreadCoordinates.ts` bounds coordinates that follow others through a sum or a table, and `emptyBox.ts` drops parts in which a condition of the rig cannot hold.
- `measureLoop.ts` gives the opening of a loop as a distance that is 0 in every pose of the rig: the way of its second frame to the places that the first one allows, and the way of a point as far out as the loop reaches through the angle by which a held turn is missed.
- A pose that misses a gap has to close the loops. `closeLoops.ts` brings them together from the middle of an open box by Newton steps that change the parameters least, and the proof reads the pair again there. Only a pose that the proof itself admits is named, and a pair is called clear only once such a pose is known.
- `covered` is the distance of the farthest point of one surface from one side of the other. `farthestMiss.ts` finds it by halving segments and triangles, because the distance of a point from a convex body has its greatest value over a segment at an end. A flat side with a notch is a union of triangles, and a round side is a bar with balls at its bends. The number is never too small and at most 1/64 of the tolerance too great.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| tolerance, most | given by the relation and the caller | metres, poses | every size |
| 1/64 of the tolerance, by which a cover may be called missed too much | keeps the search below what the relation lets go | 1 | every size |
| 6, coordinates of one proof | each further one multiplies the poses | 1 | every rig, because it is a count |
| 64, turns of a leader after which its followers have to be back | a guard. Without such a number the relation is `undecided` by name | 1 | every rig |
| 1e-12 of the stiffness of a loop, added in a Newton step | keeps a direction that nothing moves from asking for anything | 1 | every size |

At a limit nothing is called met. These questions are possible and end `untested` or `undecided` with their reason:

- A patch or a line on a mesh or on a ground, because no face of them has a name. Declare the face as a patch.
- A room whose walls stand on several links.
- A loop that holds two turns in ranges, or away from 0 while another one is free. The proof itself stays right, and only a breach is not shown by a pose.
- More than six coordinates between two parts.
- A relation that names what the rig does not have, that may be missed by no length, or that moves on a slide without a range. An error names it, and every other relation is answered.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsRigAsking.test.ts` asks a digging machine and an animal, which share nothing, and small mechanisms whose answers are laws of plane geometry: a door whose corner passes a post between two clear ends, a hand that comes back after two turns of its wheel, a beam whose range ends where its corner meets the ground, an arm of two hinges before a wall, two halves that follow one leader, a tray in a sleeve, a slider on a crank, a platform that a loop keeps level, and two loops that cannot close. A pad lies on a patch, on the face of a box and of a hull, and over a notch. A line lies on a disc, and a grip on a straight and around a bent bar. It scales one of them by 64 both ways and asks relations in another order. `readTurnHold.test.ts` and `farthestMiss.test.ts` compare two parts with closed forms. Relations that cannot be asked stand between two sound ones, whose answers have to be those that they have alone.

Four cases with loops failed in a run on commit `39082af6f5`. Their cause is repaired in the proof, and nothing has run since, the cases with relations that cannot be asked included. Repair: run the file again.

- satisfied: false
