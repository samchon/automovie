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

Preserve left and right observations separately. A single scalar cannot determine two independent dimensions. Resolve [missing observations](../research/SKILL.md#missing-observations) after applying direct measurements.

## Test feasibility

Compare coincident sites under matching protocols. Before meshing, test whether all observations can hold within their uncertainties.

Report conflicting input paths and residuals. Distinguish impossible dimensions from a section family that cannot fit them.

## Verify an edit

Remeasure the finished body from its landmarks and surface with an independent implementation of the protocol. A round trip through the builder's own inverse can repeat its error.

Vary each control alone across its range. Measure its effect at the intended site and verify that unrelated regions stay fixed in their local frames.

Flag an ineffective shape control. For a conditional control, test both its active and inactive states.
