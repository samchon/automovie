# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The points, pieces or places of the course, the state at its begin, the stated seconds, the surface or the ground under it and the tolerance decide the way. A free end is decided by both places, its two directions and their distances. The path runs through `src/internal/path-laying`, the eased step, the places of Gauss and Legendre of `motion-path`, and the shared cubics, rings and grounds of geometry. Nothing on it reads a rig or knows what moves along the way. A surface is told by its shape alone: a plane, a side that unrolls, a ball or a line.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A way through points is the cubic spline whose second derivative has no jump, which has the least integral of the squared second derivative of all curves through them at the same parameters. With a round the points move within it, and the same integral is least under one bound for each point. A free end has the least such integral of all ways of five cubics that are straight up to its clearances, after `TwoWaypointSwingGenerator` and `MultiCubicSpline1DSolver` of the IHMC open robotics software 4d2cfccb (Apache-2.0). A joint between two bends is eased by a ramp that keeps the angle and the length of both pieces. Over a surface the way is straight in coordinates in which the shortest way is straight: the plane, the unrolled side, a chord under the great circle of a ball, the metres along a line. A frame that follows a way along its own up direction is carried by two reflections for each step, which turn it about the way by nothing but an error of the fourth power of the step.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 3, greatest slope over the mean one | a cubic with slopes up to it never turns back | 1 | every size |
| 5/384 | error of a spline with stated slopes at its ends | 1 | every size |
| 0.02, least share of a straight piece | choice | share of the way | every free end |
| 0.003, width of the search for a share | choice, the integral is flat at its least value | share of the way | every free end |
| 1.5, power of a weight, and 24 rounds | choice | 1 | every round |
| 360 degrees | choice, a turn at a corner by them takes as much of the parameter as the way. Its seconds come from the timing | degrees | every corner |
| 45 degrees | choice, above it a way is not steep whatever the tolerance says | degrees | every frame along a way |
| 60 degrees | choice, chords longer than that let the rate over a ball vary by more than a sixth | degrees | every ball |
| 4096 attitudes or places, 16384 heights | choice, more are refused with the tolerance | 1 | every way |
| 1/4, 1/4, 1/2 and 1/2, 1/2 | choice, shares of the tolerance that add up to it | 1 | every surface, route and ground |

The search for both shares of a free end takes three rounds, and the weights of rounded points take 24. No proof bounds what is left in either. A way with a round keeps every round and is the least bent one that the rounds found.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsPathLaying.test.ts` checks points, stands, recorded courses with velocities, random pieces to both sides at sizes of a centimetre, a metre and a kilometre, a clothoid and the easement of Bloss against their integrals, frames along the way and free ends for random directions. It checks rounds at three sizes, a turn on the spot by 30, 90 and 150 degrees, a way along the vertical, a height field, a patch, a cylinder, a ball and a line whose corner is passed outside, inside and on it.

Sixteen of the first seventeen cases passed in a plain Node process on 2026-12-24. The other one, the rise of a level free end, was then given an expectation derived from the integral itself. No case has run since, and those for rounds, corners, steep ways, grounds, surfaces and keys between points have never run.

- satisfied: false
