# src/motion/IAutoMovieMotionHumanWalkFoot.ts#IAutoMovieMotionHumanWalkFoot.IFoot

## @evidence contracts/development/common.md#meaningful-documentation

The foot's placement and toe flexion describe one instant. The gait marks a forefoot stance when its toe pad remains the bearing point through the stance.

## @evidence contracts/development/design.md#principled-representation

The rigid ankle placement is in world metres and its attitude comes from the gait's rocker. The toes bend in degrees to retain the pad while the heel rotates about the metatarsophalangeal joint.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The stance planner sets the marker once as it selects the forefoot rule. The contact reader uses it to publish the held pad for slip and lift audits.
