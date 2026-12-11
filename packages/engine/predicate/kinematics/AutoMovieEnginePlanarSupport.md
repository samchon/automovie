# src/kinematics/AutoMovieEnginePlanarSupport.ts#AutoMovieEnginePlanarSupport.project

## @evidence contracts/development/common.md#meaningful-documentation

The projector accepts a world YZ plane, native signed joint intervals in radians, link axes with shell radii, longitudinal terminal bounds and a support height. It returns the exact trial's five world points and kinematic branch or a located input, infeasibility or unresolved-search finding.

## @evidence contracts/development/implementation.md#principled-implementation

Terminal Z and the two distal directions determine the last three pivots by rigid offsets and the cylinder or capsule's lower support function. The existing analytic two-bone solver closes the remaining triangle. Both proximal branches are available and each witness must satisfy the native joint intervals and the same shell-clearance equations. Celaya, Creemers and Ros, *Exact interval propagation for the efficient solution of planar linkages* (2007), §II and §VI, supply the triangle closure and midpoint branch-and-prune method. A box is excluded only by conservative coordinate, proximal reach or floor bounds. A box left at film resolution or the work limit is reported as unresolved unless an exact trial inside it passed. [Planar linkage reference](https://www.iri.upc.edu/files/scidoc/paperIFTOMM07.pdf)

Drake's `InverseKinematics` constructor and `AddPositionConstraint` were inspected. They correctly combine native joint bounds and world target constraints on generalized multibody positions. Porting their native mathematical-program and geometry contexts would add a general nonlinear solve, while the planar support equality and proximal triangle here have closed forms. Ozz `IKTwoBoneJob` was inspected at the commit below. Its analytic placement covers a fixed two-link target. The implementation reuses the repository's numerical two-bone solver for the analytic subproblem. [Drake implementation](https://github.com/RobotLocomotion/drake/blob/master/multibody/inverse_kinematics/inverse_kinematics.cc) · [Ozz IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc)

## @evidence contracts/development/implementation.md#efficient-algorithms

The nominal trial runs first and locked joints determine a unique longitudinal position by forward kinematics. Search prepares the proximal solver and static bounds once. The shared binary heap orders unresolved cells by distance from the nominal pose. A key has at most 4,096 midpoint trials, with two child-bound evaluations per split. Each trial uses two proximal branches at most. No package or native solver dependency is added.

# src/kinematics/AutoMovieEnginePlanarSupport.ts#AutoMovieEnginePlanarSupport.close

## @evidence contracts/development/implementation.md#principled-implementation

The closure reads the terminal's nominal Z and equivalent distal angles as one trial. It enforces the same branch, joint and ground conditions without searching, so a caller can use it between prepared keys on an admitted branch.
