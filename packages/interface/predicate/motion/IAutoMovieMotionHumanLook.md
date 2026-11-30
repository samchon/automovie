# src/motion/IAutoMovieMotionHumanLook.ts#IAutoMovieMotionHumanLook.IParams

## @evidence contracts/development/design.md#principled-representation

The look action's parameters are what a director states: what to look at, which segments may join, what drew the look and how long the action lasts. The cue is a closed union of the two senses whose reaction times differ (`seen`, `signal`), its absence the willed look, so the reaction-time draw and the refusal of an uncued look outside the attended field follow from it alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One required field, the target; the recruit, the cue and the duration are optional, each with one stated meaning when absent. Timing, shares and the reaction distribution are the law's and the owners', not parameters.

# src/motion/IAutoMovieMotionHumanLook.ts#IAutoMovieMotionHumanLook.IAt

## @evidence contracts/development/common.md#meaningful-documentation

The comment states which segments turn and in what order, how each part's ramp is timed from the shift's measure or the stated ramps, what a `cue` changes, and what `peak` scales; each field states its default, its unit and what reads it (`AutoMovieMotionHumanFrame.at` for the target).

## @evidence contracts/development/design.md#principled-representation

It extends the generic influence with the window the phases name, so a look is placed and ramped like every other command, and its target is a frame reference read at each second (`live`) or once (`frozen`), so a moving target needs no other contract. The cue is the same closed union the look law takes, `seen` or `signal`, its absence meaning a willed look toward a known place: the measured difference is only whether the target was foreseen, with the saccade leading the head toward an unforeseen one (Zangemeister and Stark 1982) and the head starting with or before the eyes toward a foreseen one (Moschner and Zangemeister 1993).

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases and the target are required, and every refinement (the recruit, the cue, the tracking, the reaction delay, the hanging arms) is optional with one stated meaning when absent. The eye and head shares and the turn timings are not fields: they are the defaults the owner reads and reports, so a law cannot fork them.

# src/motion/IAutoMovieMotionHumanLook.ts#IAutoMovieMotionHumanLook.ITilt

## @evidence contracts/development/common.md#meaningful-documentation

The comment states that the roll has no target, and the field states its unit, degrees of lateral flexion, and its sign, positive toward the performer's left shoulder.

## @evidence contracts/development/design.md#principled-representation

A tilt is the influence's window and one angle at full weight, the shape every additive command takes, so its ramps and its peak are the phases' own.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One field beyond the window: how the roll is shared over the cervical joints is the owner's, not the caller's.

# src/motion/IAutoMovieMotionHumanLook.ts#IAutoMovieMotionHumanLook.IMeasure

## @evidence contracts/development/common.md#meaningful-documentation

Each field states what it is read as: the target by `AutoMovieMotionHumanFrame.at`, the recruit's default, the second since the action's start, and the posture the shift starts from with its default.

## @evidence contracts/development/design.md#principled-representation

A measure reads the same target and recruit a look takes, at one second and from one posture, so a law sizes its phases on exactly the shift the look will make.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two required fields, the target and the second; the recruit and the posture are optional with stated defaults.

# src/motion/IAutoMovieMotionHumanLook.ts#IAutoMovieMotionHumanLook.IMeasured

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the direction's frame and the turn-time laws with their sources, the saccade main sequence (Bahill, Clark and Stark 1975) and the head and trunk timing marked provisional after Zangemeister and Stark 1981; each field states its unit and sign.

## @evidence contracts/development/design.md#principled-representation

The direction is two angles in the hips' frame, the form the split reads, and each part's turn time is its own field, so a law can size a phase on the slowest part or on the eyes alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five numbers, all derived: nothing in it is a setting a caller could change.
