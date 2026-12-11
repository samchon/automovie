# src/motion/IAutoMovieMotionHumanGrapple.ts#IAutoMovieMotionHumanGrapple.IScene

## @evidence contracts/development/common.md#meaningful-documentation

The scene names a story beat, its clock and its lead side. Built-in blocking is documented for two beats, and other beats require authored posture cues. Both roles can first share an optional open-palm picture cue.

## @evidence contracts/development/design.md#principled-representation

The scene alternatives express whether the director can omit blocking. Both roles receive the same scene values.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Blocking selects each actor's posture cue. The scene owns their shared timing and names the optional paired cue.

# src/motion/IAutoMovieMotionHumanGrapple.ts#IAutoMovieMotionHumanGrapple.IClock

## @evidence contracts/development/common.md#meaningful-documentation

The duration is positive seconds of blocking. The optional shared cue runs before the blocking, and the lead side selects the direction of the authored pose.

## @evidence contracts/development/design.md#principled-representation

Both scene variants inherit the clock. The law bounds the duration and owns the shared accent and settle fractions.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clock holds only scene-wide values. Each occurrence gets its performer and partner from the cast.

# src/motion/IAutoMovieMotionHumanGrapple.ts#IAutoMovieMotionHumanGrapple.IStageContact

## @evidence contracts/development/common.md#meaningful-documentation

Each actor names a free palm. The optional shared picture point is in world metres, and the approach, dwell and return use seconds. The meeting supplies the natural point and dwell when absent.

## @evidence contracts/development/design.md#principled-representation

The full role record requires a palm for both actors, and the stage command bounds the authored time spans, checks the hand's custody and delegates placement and reach.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The scene provides a common point and hand for each role. The meeting and reach commands own the palm frames, timing admission and arm paths.
