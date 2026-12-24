# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The points or pieces of the course, the state at its begin, the stated seconds and the tolerance decide the way. A free end is decided by both places, its two directions and their distances. The path runs through `src/internal/path-laying`, the eased step, the places of Gauss and Legendre of `motion-path` and the shared cubics of geometry. Nothing on it reads a rig or knows what moves along the way.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A way through points is the cubic spline whose second derivative has no jump, which has the least integral of the squared second derivative of all curves through them at the same parameters. A free end has the least such integral of all ways of five cubics that are straight up to its clearances, after `TwoWaypointSwingGenerator` and `MultiCubicSpline1DSolver` of the IHMC open robotics software 4d2cfccb (Apache-2.0). A joint between two bends is eased by a ramp that keeps the angle and the length of both pieces.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 3, greatest slope over the mean one | a cubic with slopes up to it never turns back | 1 | every size |
| 5/384 | error of a spline with stated slopes at its ends | 1 | every size |
| 0.02, least share of a straight piece | choice | share of the way | every free end |
| 0.003, width of the search for a share | choice, the integral is flat at its least value | share of the way | every free end |
| 90 degrees | choice, up to it four numbers of an attitude go straight | degrees | stands and free ends |

The search for both shares of a free end takes three rounds, and no proof bounds what is left.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathLaying.test.ts` checks points, stands, recorded courses with velocities, random pieces to both sides at sizes of a centimetre, a metre and a kilometre, a clothoid against its integral, frames along the way and free ends for random directions. Sixteen of its seventeen cases passed in a plain Node process on 2026-12-24. The other one, the rise of a level free end, was then given an expectation derived from the integral itself, and has not run since.

Refused as not laid yet, although the request is possible: a round about points, a surface, the heights of a ground, a turn on the spot at a corner, a way along the upright of its frame, and a turn by more than 90 degrees at a stand or on a free end.

- satisfied: false
