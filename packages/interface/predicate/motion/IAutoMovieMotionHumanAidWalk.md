# src/motion/IAutoMovieMotionHumanAidWalk.ts#IAutoMovieMotionHumanAidWalk.IStation

## @evidence contracts/development/common.md#meaningful-documentation

The station marks the aid and both feet's floor displacement, heading and duration. It can carry an optional pause after both steps or a brace course before and during the steps.

## @evidence contracts/development/design.md#principled-representation

One station holds both the endpoint and the clock that the prop and performer read. The braced clock admits its phases under the same duration as the ordinary station.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The station carries the authored endpoint, duration and timing choices. The prepared route owns the resulting floor frames and stance events.

# src/motion/IAutoMovieMotionHumanAidWalk.ts#IAutoMovieMotionHumanAidWalk.IBrace

## @evidence contracts/development/common.md#meaningful-documentation

Advance, settle and first step are positive seconds. The second step takes the remaining time. Load is the fraction of body weight named on the aid through both steps.

## @evidence contracts/development/design.md#principled-representation

The station builder requires an ordered plant, load and pair of steps. The brace's load lies strictly between zero and the full body weight.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The three authored times determine the one remaining step time. The hand fits and follows the staged prop frame, with the authored curve used to admit that placement.
