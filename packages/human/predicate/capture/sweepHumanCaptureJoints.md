# src/capture/sweepHumanCaptureJoints.ts#sweepHumanCaptureJoints

## @evidence contracts/development/common.md#meaningful-documentation

The sweep documents its degree samples, exclusions, order and pose names. It gives the midpoint convention both for ranges containing zero and for ranges that exclude neutral. It states that each entry holds the joint's other axes at an explicit clinical zero, and why a null would not.

## @evidence contracts/development/implementation.md#principled-implementation

The prepared skeleton supplies both the limits and the set of available counterparts. Skipping a left bone requires a corresponding right bone. Rotating the root would change the view of the whole figure. Sampling half an endpoint can leave an interval lying entirely on one side of zero, so those intervals contribute their own midpoint and endpoints. Duplicate and neutral values are removed per axis. A null leaves a rest offset in place, such as an A-pose arm's abduction, so the other axes take an explicit 0 wherever their range admits zero. An absent axis, or a range that excludes zero, stays null, because 0 is not a pose it can take.

## @evidence contracts/development/implementation.md#efficient-algorithms

One set of bone names serves all counterpart checks. Each constrained axis contributes at most four candidates. A single traversal emits the entries in skeleton order and retains no state between calls.
