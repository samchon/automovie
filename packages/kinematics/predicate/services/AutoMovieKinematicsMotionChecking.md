# src/services/AutoMovieKinematicsMotionChecking.ts#AutoMovieKinematicsMotionChecking.check

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The motion alone decides the answer. `checkStagedMotion.ts` and its helpers compare a number with the count of the list that it points into, a length with the length that follows from another list, and a second with its neighbours. Names of bodies are compared with each other for equality and never read.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A stored form is tested as a whole before anything plays it, the practice of animgraph, whose revision stands at `checkStagedMotion`. The rules follow from the comments of the compiled types, one for each number that a reader uses as an index and each length on which it relies.

Four constants stand here, none with a length or a mass in it, so they hold for a body of any size. In `checkCurve.ts` the length of a quaternion is 1 within 1e-6 at the ends of a piece, which `IAutoMovieRigidTransform` states for every rotation. In the middle of a piece it is at least 0.5, so that dividing by it at most doubles a rounding error. In `checkLoose.ts` the three weights of a point add up to 1 within 1e-9, and the steps of a block may fall short of its end by 1e-9 of its length. Both allow the rounding of a few divisions with more than a million times that to spare. No search and no limit ends the work: the motion is walked once.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionChecking.test.ts` walks a motion in which an excavator holds a horse, the horse a person and the person a slab. It breaks each kind of number in turn and expects one finding with its path, cuts and extends each kind of array, and shifts placements, orders and events. It does the same with the passes of a curve that repeats, and with the stored states of a cloth that is cut twice and of a cord. A refused motion names a member that does not exist, or lacks a number that a reader would use, so no reader could play it.

Unproven: the tests of passes and of loose parts were never run, and those that check written stagings were not run since the reading and the cut of phases have bodies. Repair: run the file.

- satisfied: false
