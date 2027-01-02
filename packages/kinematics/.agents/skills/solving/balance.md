# Preserve planted and held features

## Correct the root

Follow the authored path and orientation. Keep the incoming root when only joint channels change. Move free coordinates to place the feature at its target at the cue. Preserve joint limits and priorities.

## Choose check times

Inspect approach, acquisition, holds, release and recovery. Evaluate both sides of cuts and all knots. For an interval guarantee, [bound the error](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval) between samples. Report sampled checks as samples.

## Correct the motion

Compose the local offset with the moving anchor at each requested time. Keep allowed slides and turns free. At a switch express the outgoing world pose in the new local frame. Blend approach and departure to preserve intended rates. Report remaining slip or orientation error with its interval.
