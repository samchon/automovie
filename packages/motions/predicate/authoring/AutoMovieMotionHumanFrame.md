# src/authoring/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.affordanceDistance

## @evidence contracts/development/common.md#meaningful-documentation

The share lies between minus one half and one half, with zero at the named affordance's centre. The signed result is in metres along the affordance's own X axis. A site without a stated length refuses.

## @evidence contracts/development/implementation.md#principled-implementation

The affordance's physical length supplies the distance represented by one unit of share. Admission and the refusal's alternatives use the same prop's affordances as the displacement.

## @evidence contracts/development/implementation.md#efficient-algorithms

One prop read and one site lookup supply the scalar. The possible alternatives are collected only when the site cannot provide a length.

# src/authoring/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.verifyHandContact

## @evidence contracts/development/common.md#meaningful-documentation

The part verifies the hand's contact on a placed film at the requested action second, with the caller's maximum distance in metres. A cut before the cue abandons its check.

## @evidence contracts/development/implementation.md#principled-implementation

The placed bone and surface define the displayed point. A nearest patch uses the displayed shoulder before applying the target offset. The distance and the reported error use those world points.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation fixes the surface, requested bones and film second. Verification reads one set of displayed bones and one target frame at that second. The returned track drives no channels.

# src/authoring/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.distance

## @evidence contracts/development/common.md#meaningful-documentation

The input is a signed share of stature, hand length or combined upper arm and forearm. The result is in metres for the supplied performer.

## @evidence contracts/development/implementation.md#principled-implementation

The selected body measure is expressed in metres. The upper arm and forearm lengths add before multiplying the share.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operation reads the selected measures and performs fixed arithmetic during preparation.

# src/authoring/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.armOffset

## @evidence contracts/development/common.md#meaningful-documentation

The landmark uses arm lengths. The optional radius contributes outward metres, with a positive result along the left-side X direction or a negative result along the right-side X direction.

## @evidence contracts/development/implementation.md#principled-implementation

Scaling all components by the same limb length preserves the authored proportions. Only the lateral coordinate takes the side’s sign and the extra radius.

## @evidence contracts/development/implementation.md#efficient-algorithms

One arm length supplies all three components. The resulting fixed offset enters the frame target directly.

# src/authoring/AutoMovieMotionHumanFrame.ts#AutoMovieMotionHumanFrame.relativePoint

## @evidence contracts/development/common.md#meaningful-documentation

A world point stays in world axes. A performer-relative point remains a live root offset, in metres or statures as declared. An unspecified target uses the default place ahead.

## @evidence contracts/development/implementation.md#principled-implementation

An entered performer’s own sites use the active posture. Other people and props retain their named entity. The frame evaluator resolves those references later on the action clock.

## @evidence contracts/development/implementation.md#efficient-algorithms

The resolver constructs one target and scales only a stature-relative point. It performs no pose sampling.
