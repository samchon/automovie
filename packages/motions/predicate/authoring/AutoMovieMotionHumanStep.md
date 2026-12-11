# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.measureOver

## @evidence contracts/development/common.md#meaningful-documentation

The measurement reports the two authored swing durations and the near edge's actual and feasible distances from the mean flattened entry ankles. It uses the selected lead, the actual displayed toe sockets and the obstacle's named extent.

## @evidence contracts/development/implementation.md#principled-implementation

The timing retains the dynamic-similarity scale. The minimum is the most advanced displayed toe. The maximum allows enough horizontal reach for the far landing, including the obstacle depth and heel room used by `over`.

# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

## @evidence contracts/development/implementation.md#principled-implementation

The obstacle exposes a fixed near edge and depth. Both swings follow the existing rounded clearance path. The two seam preparations use separately measured vertical corrections with zero rate and acceleration at toe-off and touchdown. The trail landing still lowers about its ball. [MIT Cheetah's `FootSwingTrajectory`](https://github.com/mit-biomimetics/Cheetah-Software/blob/c71c5a138d3e418cc833e94e25357ceea8955daa/common/src/Controllers/FootSwingTrajectory.cpp#L14-L29) separates horizontal transport and vertical clearance in its swing. This implementation uses AutoMovie's existing minimum-jerk and fitted-socket clearance because a fixed swing height does not account for an articulated sole passing a kerb. [Chou and Draganich](https://doi.org/10.1016/S0021-9290(96)00161-3) measured the trailing limb's distinct clearance and knee flexion, reflected in the separate trailing clearance and forefoot landing.

## @evidence contracts/development/implementation.md#efficient-algorithms

Clearance probes fit the two swings during preparation. A failed probe can raise its span's envelope without editing another foot's path or the pelvis grid. The shipped part samples native root, joint and limb tracks.

## @evidence contracts/development/common.md#meaningful-documentation

`everyday-step-sweep` uses the same drawn 10 cm kerb across the sweep. It reports the stand-off, all six articulated sole socket clearances, far-side plants, slip and joint-range checks. The side view exposes toe-off, obstacle clearance, touchdown and settling at recorded times.

# src/authoring/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climb

## @evidence contracts/development/implementation.md#principled-implementation

A stair swing leaves a print vertically, then follows one prepared path certified against the heel, ball and toe requirements along the flight. It lowers vertically at the next print. Toe rocker stays continuous with both bearing poses and returns to neutral during the profiled traversal.

## @evidence contracts/development/implementation.md#efficient-algorithms

The clearance path, release and receiving shares and toe track boundaries are prepared once per swing. Its trajectory reads the encoded phases at the requested second.
