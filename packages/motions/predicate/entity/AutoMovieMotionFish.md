# src/entity/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose

## @evidence contracts/development/common.md#meaningful-documentation

The displayed fish uses the authored fixed placement, hinged wave and film interval. A refused wave keeps that placement and reports its original findings.

## @evidence contracts/development/implementation.md#principled-implementation

The chain kernel checks the transverse wave and hinge travel against the rest rig. Both the clock and the chain can report their independent findings. The held pose uses the actual authored placement.

## @evidence contracts/development/implementation.md#efficient-algorithms

The chain and placement transform prepare once. Endpoint poses are read at preparation and other samples evaluate only the selected second.
