# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The way of the carrier, the times, the rest place that the rig states for an end, the outline of the ground and the directions of the relation decide the place. The path runs through `src/internal/contact-placing`, the holder and the pieces of `pose-joining`, `refuseWay`, the tree sweep and the reach. An end is found by its site, and nothing on the path asks how many a rig has, what they are called or in which order they follow each other.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A place is the frame of the carrier composed with the rest place of the end, as in `ContinuousStepGenerator.calculateNextFootstepPose2D` of the IHMC open robotics software 4d2cfccb (Apache-2.0) and `getFootPositionFromUnicycle` of unicycle-footstep-planner dbfb496c (BSD-3-Clause). Both read it at the begin of a contact. Here it is read in the middle, because the push before it and the pull after it then cancel. The derivation stands in `wantPlace`. The nearest allowed place lies on at most two lines or circles of the border, so all candidates are listed and none is searched.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1/2, the middle | derived in `wantPlace` | share of the contact | every height, mass and number of contacts |
| 1e-12 of the greatest length | rounding of a double | share | every size |
| 1e-9 of the longest missing reach | choice, how finely a refusal tells it | share | every size |

The greatest reach is tested at both ends of a contact and the least one also in the middle. That the farthest place is at an end is proven for a straight way alone.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsContactPlacing.test.ts` places the contacts of a body with four chains on two carriers and of one with six equal chains on one carrier. `nearestPlace.test.ts` compares 300 random regions with a grid and needs no rig. None of the cases of the service and none of `nearestPlace.test.ts` has run yet. Six cases also wait for the body of `AutoMovieKinematicsReach.bound`: both of the first group and the four whose names say so.

Refused as not chosen yet, although the request is possible: a place between two ends, a ground on a line, a solid, a loose part or an outline that is not convex, a moment of comparison that the author names, and limits that change. Two ends that rest at one place are both set there.

- satisfied: false
