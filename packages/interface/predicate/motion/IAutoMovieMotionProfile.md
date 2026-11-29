# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the five closed forms, the joint units (degrees or metres), film seconds, the hold before a start and the engine owner that admits and plans a profile.

## @evidence contracts/development/design.md#principled-representation

A closed union tagged by a literal `type` gives each profile only the fields its closed form reads, so a pendulum cannot carry caps and a trapezoid cannot carry a body. Positivity of caps, an increasing minimum-jerk window and a release within the libration well are admitted by `AutoMovieEngineMotionProfile.prepare`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the profile contract A4 specified for joints of any entity (#4329, K7 and S6): fixtures, props, operated vehicle doors and human-led drives name it. It replaces the archetype track's private ease and swing parameters without adding a member no consumer reads.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the quintic, the normalised time it reads and its source, Flash and Hogan 1985.

## @evidence contracts/development/design.md#principled-representation

Endpoints and an explicit window are the quintic's only inputs; the engine refuses a window that does not end after its start.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It is the default hand-driven profile A4's fixture and drive tables use; no option beyond the window and values is needed by them.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects the minimum-jerk closed form.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk.from

## @evidence contracts/development/common.md#meaningful-documentation

The value held at and before the start, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk.to

## @evidence contracts/development/common.md#meaningful-documentation

The value held at and after the end, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second the move begins.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IMinimumJerk.end

## @evidence contracts/development/common.md#meaningful-documentation

The film second it ends; it must follow the start.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the accelerate, hold and brake shape, the triangle on a short move and that the end follows from distance and caps.

## @evidence contracts/development/design.md#principled-representation

Two caps and the endpoints fix the time-optimal rest-to-rest move, so its end is derived rather than authored and cannot disagree with the caps. The engine refuses a cap that is not positive.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Rate and acceleration caps are what a motorised slider or a crane trolley states; jerk-limited motion is its own variant.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects the trapezoid.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.from

## @evidence contracts/development/common.md#meaningful-documentation

The value at and before the start, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.to

## @evidence contracts/development/common.md#meaningful-documentation

The value at and after the derived end, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second the move begins.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.rate

## @evidence contracts/development/common.md#meaningful-documentation

The positive rate cap in the joint's unit per second.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.ITrapezoid.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The positive acceleration and braking cap in the joint's unit per second squared.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the seven-segment double-S, its source (Biagiotti and Melchiorri 2008, section 3.4), its continuous acceleration and its derived end.

## @evidence contracts/development/design.md#principled-representation

Three caps and the endpoints fix the double-S for zero boundary rates; the engine admits positive caps and derives the segment times.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An elevator car's trip between floors is the consumer A4 names; it is the only variant with continuous acceleration under all three caps.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects the double-S.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.from

## @evidence contracts/development/common.md#meaningful-documentation

The value at and before the start, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.to

## @evidence contracts/development/common.md#meaningful-documentation

The value at and after the derived end, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second the move begins.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.rate

## @evidence contracts/development/common.md#meaningful-documentation

The positive rate cap in the joint's unit per second.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The positive acceleration and braking cap in the joint's unit per second squared.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IJerkLimited.jerk

## @evidence contracts/development/common.md#meaningful-documentation

The positive jerk cap in the joint's unit per second cubed.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the critically damped closed form, how the frequency becomes `ω`, the rest at release, the absence of overshoot and the infinite end.

## @evidence contracts/development/design.md#principled-representation

A natural frequency alone fixes a critically damped closer; the damping ratio is one by construction, so no field can make it oscillate. The engine admits a positive frequency.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A door on its closer is the consumer; MuJoCo and Jolt state springs the same way, as a frequency with a damping ratio.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects the closer.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped.from

## @evidence contracts/development/common.md#meaningful-documentation

The value at and before release, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped.to

## @evidence contracts/development/common.md#meaningful-documentation

The value approached and never quite reached, in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second of release.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IDamped.frequency

## @evidence contracts/development/common.md#meaningful-documentation

The positive natural frequency in hertz.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPendulum

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the pendulum equation, what `θ` measures, the lossless swing and infinite end, and the libration-well condition.

## @evidence contracts/development/design.md#principled-representation

A release angle and a body fix the exact libration; the engine refuses a release 180 degrees or more from rest, the one domain condition the type cannot express, and body figures that are not positive.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Swings, hanging signs, bells and a released trebuchet arm read it; the archetype track's large-swing branch now delegates to it.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPendulum.type

## @evidence contracts/development/common.md#meaningful-documentation

The literal selects the pendulum.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPendulum.release

## @evidence contracts/development/common.md#meaningful-documentation

The joint's value at release in degrees, held at rest before the start.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPendulum.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second of release.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPendulum.pendulum

## @evidence contracts/development/common.md#meaningful-documentation

The hung body's figures, which set the frequency and the rest.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IBody

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the body as the pendulum equation reads it and its origin in the archetype track's pendulum figures.

## @evidence contracts/development/design.md#principled-representation

Moment, mass and arm give `ω = sqrt(m g A / I)` and rest gives the hanging value; positivity is admitted by the engine.

## @evidence contracts/development/design.md#minimal-and-owned-surface

These are exactly the figures `AutoMovieArchetypeTrack.pendulum` derives from an archetype's mass properties, so archetypes pass them through unchanged.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IBody.moment

## @evidence contracts/development/common.md#meaningful-documentation

The positive moment of inertia about the hinge axis, kg m squared.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IBody.mass

## @evidence contracts/development/common.md#meaningful-documentation

The positive swinging mass in kilograms.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IBody.arm

## @evidence contracts/development/common.md#meaningful-documentation

The positive lever of the centre of mass square to the axis and the horizontal, metres.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IBody.rest

## @evidence contracts/development/common.md#meaningful-documentation

The joint's value in degrees where the body hangs lowest.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IState

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a value with its first two time derivatives at one second.

## @evidence contracts/development/design.md#principled-representation

Every variant has an analytic rate and acceleration, so the state carries them instead of leaving consumers to difference the value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Couplings read the value, launch rules the rate, and secondary motion and suspension the acceleration.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IState.value

## @evidence contracts/development/common.md#meaningful-documentation

The value in the joint's unit.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IState.rate

## @evidence contracts/development/common.md#meaningful-documentation

The rate in the joint's unit per second.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IState.acceleration

## @evidence contracts/development/common.md#meaningful-documentation

The acceleration in the joint's unit per second squared.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPlan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the plan is admitted once and sampled as a pure function of film seconds.

## @evidence contracts/development/design.md#principled-representation

`prepare` establishes the plan from a copy of the profile's numbers, so `at` depends only on its argument; the end is infinite for profiles that never settle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Start and end bound the window consumers schedule against; `profile` lets a reader tell which form it samples.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPlan.profile

## @evidence contracts/development/common.md#meaningful-documentation

The profile planned, as admitted.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPlan.start

## @evidence contracts/development/common.md#meaningful-documentation

The film second motion begins.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPlan.end

## @evidence contracts/development/common.md#meaningful-documentation

The film second it rests at its last value, or infinity for the closer and the pendulum.

# src/motion/IAutoMovieMotionProfile.ts#IAutoMovieMotionProfile.IPlan.at

## @evidence contracts/development/common.md#meaningful-documentation

The state at a film second, at rest before the start and after the end.
