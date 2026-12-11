# src/authoring/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence contracts/development/common.md#meaningful-documentation

A hand reaches a named site and publishes its closure, hold and any release. A supporting second hand on a rigid prop can follow the carrying part laid beneath it.

## @evidence contracts/development/implementation.md#principled-implementation

The affordance's material frame fits the wrist and closed digits. For a rigid prop already held by the other hand, its observed entry transform binds the named site to that carrying bone. Grasp choice reads the site on the fitted carrying posture at closure and the reach follows the same site on the moving hand. The support keeps the original prop custody.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the rigid hand-relative and prop-relative transforms and takes one fitted closure sample for grasp calibration. Tracking reuses the same bound site transform while evaluating the reach. Static or articulated props use their placed site reader.

# src/authoring/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

## @evidence contracts/development/common.md#meaningful-documentation

The tool is held at entry. The specified tool site matches a receiver's angular joint site through the authored turn before the hand withdraws.

## @evidence contracts/development/implementation.md#principled-implementation

The receiver's admitted travel curve produces the displayed joint state and the moving target used by the established held-effector reach. The original grip continues through the action.

## @evidence contracts/development/implementation.md#efficient-algorithms

One receiver, one angular curve and one arm trajectory are prepared. The material-frame reader uses that curve during fitting and the plan publishes it for playback.
