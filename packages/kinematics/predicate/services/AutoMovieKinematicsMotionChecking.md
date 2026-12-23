# src/services/AutoMovieKinematicsMotionChecking.ts#AutoMovieKinematicsMotionChecking.check

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The motion alone decides the answer. `checkStagedMotion.ts` and its helpers compare a number with the count of the list that it points into, a length with the length that follows from another list, and a second with its neighbours. Names of bodies are compared with each other for equality and never read.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A stored form is tested as a whole before anything plays it, the practice of animgraph, whose revision stands at `checkStagedMotion`. The rules follow from the comments of the compiled types, one for each number that a reader uses as an index and each length on which it relies.

Two constants stand in `checkCurve.ts`. The length of a quaternion is 1 within 1e-6 at the ends of a piece, a number without a unit that `IAutoMovieRigidTransform` states for every rotation. In the middle of a piece the length is at least 0.5, so that dividing by it at most doubles a rounding error. Neither has a length or a mass in it, so both hold for a body of any size. No search and no limit ends the work: the motion is walked once.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionChecking.test.ts` walks a motion in which an excavator holds a horse, the horse a person and the person a slab. It breaks each kind of number in turn and expects one finding with its path, cuts and extends each kind of array, and shifts placements, orders and events. A refused motion names a member that does not exist, or lacks a number that a reader would use, so no reader could play it. Loose parts and curves that repeat are refused as not read yet, in `findUnsupported.ts`.

Unproven: the rigs of these tests come from `AutoMovieKinematicsRigAdmission.admit`, whose body is missing, so the tests have not passed. Written motions wait for `AutoMovieKinematicsStagingReading.read` and `AutoMovieKinematicsPhaseCut.cut`. Repair: write those bodies.

- satisfied: false
