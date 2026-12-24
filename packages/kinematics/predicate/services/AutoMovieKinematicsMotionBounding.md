# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.bound

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves, the placements, the tree and the solids of each rig and the stored points of loose parts decide the bounds. `heldSpans.ts` cuts the interval at changes of a holder, `chainBodies.ts` collects what holds a body, `boundLinks.ts` carries bounds of derivatives outward over the links, and `encloseSolid.ts` lays a box around each solid by its kind of shape. No id is read.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- A polynomial and its derivatives lie in the hull of their control values, by Drake, `bezier_curve.cc`, named at `encloseSolid`.
- The speed of a point follows from the rates of the joints and the lengths behind them, by HPP, `solid-solid-collision.cc`, named there too. It is carried up to the fourth derivative in one pass outward, in the order of Pinocchio, `kinematics.hxx`, named at `boundLinks`.
- `1/384` and `√3/216` are the greatest errors of the cubic through both ends and rates and of its rate, for a fourth derivative of 1 on a length of 1. `1/8` and `1/2` are those of a line and of the nearer end. They have no unit and hold for every curve with bounded derivatives.

Each bound is widened by `2^-40` of its size, about 80 times the rounding of a pass over 150 links. A section whose attitude has no bound is halved at most 8 times. When that ends the work, the answer is refused as `undecided` with the body and the seconds. A mesh is enclosed by its box, so its bound may be larger than the mesh.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionBounding.test.ts` moves seven unlike rigs, held and free, and finds no point of a solid outside its bound and none faster. A steady turn, a thrown ball and a wheel that rolls on a moving bed have bounds that follow from their laws, and the excess over an arc falls with the square of the length of the part. Further tests cross a hit, begin and end a body, repeat a curve, bend loose parts in the world and in a link, and lay a ground under each rule of height.

The refusals are an interval that leaves the motion or ends before it begins and a number of no body. The motion states nothing there.

Unproven: the tests are written and were not run yet. Repair: run them.

- satisfied: false
