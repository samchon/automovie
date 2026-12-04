# src/authoring/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.take

## @evidence contracts/development/common.md#meaningful-documentation

The command takes a fighting stance over the supplied formation window and holds it through the named end. The entry selects the lead when absent and supplies the support order and the stance line unless a facing target overrides it. The body measures set the distance, angles, and sink. A foot already within the stance tolerance stays on its entered plant. A step raises the sole using `step.clearance`. The command reports its root, head, and leg tracks and foot plants. A reversed formation or an early hold end is a parameter refusal.

## @evidence contracts/development/implementation.md#principled-implementation

The stance dimensions and foot angles follow the IBA coaching manual. Each swing starts from its displayed entry and ends at its stance landing. Minimum-jerk progress moves the foot horizontally while the lowest point of the sole decides how much the ankle rises. Each held ankle keeps a constant world placement. The leg fits its swivel to the prescribed ankle rotation and the prepared pelvis frame, so the ankle can hold its rotation as the body sinks or bounces.

## @evidence contracts/development/implementation.md#efficient-algorithms

The root and head tracks, swing curves, and swivel fits are prepared before playback. The foot path uses its authored lift and landing stops and adds intermediate keys against the shared film refinement bounds. Between keys the evaluator reads the prepared curves and closes the leg analytically. The returned part keeps the final tracks, plant windows, and the clearance default it read.

# src/authoring/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.hold

## @evidence contracts/development/common.md#meaningful-documentation

The command holds either or both gloves on the body through the given window. An optional arrival time moves them from the displayed entry into the guard. The lead and style set the glove carriage. The result is a prepared arm track for each selected side.

## @evidence contracts/development/implementation.md#principled-implementation

A minimum-jerk track weight blends the guard's joint angles over the displayed entry when the guard has a formation interval. At arrival and through the hold, the lead glove sits in front of the turned shoulder with clearance outside the ear, and the rear glove sits outside the ear. Their lateral placement is perpendicular to the face's horizontal forward direction. Each fitted goal rides the head frame as the underlying stance changes.

## @evidence contracts/development/implementation.md#efficient-algorithms

The two arms share the prepared posture and guard goals at each applicable head and trunk key. Each held arm fits once per guard key. Playback reads the arm curves and the live carrier bone without repeating the fits.
