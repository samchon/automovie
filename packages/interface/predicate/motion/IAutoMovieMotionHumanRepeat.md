# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.Stroke

## @evidence contracts/development/design.md#principled-representation

A closed union of the cycle shapes the repeating tasks need (between two goals, round a closed path, an aimed sweep, a twist, a pivoted swing, a slide, a meeting's pump, a joint's swing), tagged by `type`, so one repeat command serves a wave, a hammer, a saw, a handshake and a nod.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Eight variants; another cycle shape is an additive variant.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IBetween

## @evidence contracts/development/design.md#principled-representation

A cycle between two goals is fixed by the goal it starts and ends at and the goal it turns at, each a full effector goal.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and two goals.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.ITrace

## @evidence contracts/development/design.md#principled-representation

A cycle round a closed path is the effector, the path and the frame it is read in, the same path type the trace owner draws.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one effector, one path and one frame.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IAim

## @evidence contracts/development/design.md#principled-representation

A sweep aims an axis of the effector from one target to the other and back, so a hose or a flashlight sweeps without a path being authored.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one effector, one axis and two targets.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.ITwist

## @evidence contracts/development/design.md#principled-representation

A twist turns a held site's axis by an angle and back, within the forearm's rotation.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one effector and one angle.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IPivot

## @evidence contracts/development/design.md#principled-representation

A pivoted swing is where the face lands, the joint it turns about and how far it swings out, so a hammer's arc is a rotation about the wrist or the elbow, not a path.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one goal, one joint and one angle.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.ISlide

## @evidence contracts/development/design.md#principled-representation

A slide passes a point along a line by a travel each way; the line is either the held tool's grip-to-face line or a stated direction, so a saw follows its own blade.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one goal, one line and one travel.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IMeeting

## @evidence contracts/development/design.md#principled-representation

A pump oscillates a shared meeting point by an amplitude along world up, so both partners' hands move as one: every role repeats it over the same film window on equal cycles at the nominal amplitude, with no performer's scatter, because a scatter drawn per performer would part the joined hands.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag, one meeting and one amplitude.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IJoint

## @evidence contracts/development/design.md#principled-representation

A joint's swing is the clinical angles at each cycle's turn, added over the posture beneath, so a nod, a head shake or a beckoning curl repeats without an effector goal; the angles reuse the joint primitives' own type.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One tag and one set of angles.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IOf

## @evidence contracts/development/design.md#principled-representation

A repeat is a stroke, a whole number of cycles and the window they fill on the act's instants, with the point that strokes for a stroke that names none (a pivot's face, a slide's blade), an optional amplitude envelope and an optional prefix for each cycle's decisive event.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases, the stroke, the count, two instants and three optional refinements.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.ILength

## @evidence contracts/development/design.md#principled-representation

How long a repeat lasts follows from its stroke's excursion, its count and a pace, so a law can size the repeat's phase before laying it out; a pivot's excursion is the arc its face sweeps, so its point is named.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One stroke, one count, an optional point and an optional pace.

# src/motion/IAutoMovieMotionHumanRepeat.ts#IAutoMovieMotionHumanRepeat.IStart

## @evidence contracts/development/design.md#principled-representation

Where a stroke starts depends only on the stroke, so a law can reach that point before the repeat opens.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One stroke.
