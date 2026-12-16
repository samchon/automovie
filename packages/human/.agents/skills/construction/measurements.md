# Measurements

## Define the observation

Record side, landmarks, posture, breathing or contraction state, units and anatomical frame. Specify the measurement operator.

| Measure | Required definition |
| --- | --- |
| Straight span | Two endpoints in one frame |
| Projection | Axis or plane and the landmarks projected onto it |
| Surface distance | Route on the skin between landmarks |
| Girth | Tape path, tension convention and section plane for a planar cut |

Locate skeletal landmarks, joint centres and skin landmarks separately. Derive tissue offsets from independent evidence. Keep stature and measured segment lengths independent. Check their compatibility in the recorded stance with the offsets at the head, joints and soles.

## Resolve the person

Preserve left and right observations separately. Resolve [missing observations](../research/SKILL.md#missing-observations) after applying direct measurements. Do not infer two independent dimensions from one scalar alone. Expose the remaining choices or supply documented priors.

Check whether the observations can hold together within their uncertainties before building the mesh. Compare only coincident sites under matching protocols. Report conflicting input paths and residuals instead of clamping a measurement. Distinguish impossible dimensions from a section family that cannot fit them.

## Verify an edit

Remeasure the finished body from its landmarks and surface with an independent implementation of the protocol. A round trip through the builder's own inverse can repeat its error.

Vary each control alone across its admitted range. Measure the intended change at its site and check that unrelated regions stay fixed in their local frames. Flag a shape control with no geometric effect. For a conditional control, exercise its enabling state and verify the inactive case.
