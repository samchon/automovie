# src/authoring/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.IOrienting

## @evidence contracts/development/common.md#meaningful-documentation

The cue chooses the reaction sense. The supplied field is an uncued horizontal limit in degrees, and the hold range supplies seconds when no duration is authored.

## @evidence contracts/development/design.md#principled-representation

The existing cue and recruitment types constrain the response inputs. Field admission and total-time validation occur when Look prepares the response.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The look owner reads the frame target, recruited turn timing and existing variation range. The resulting response phases can also time a look in a scene.

# src/authoring/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.IOriented

## @evidence contracts/development/common.md#meaningful-documentation

The named phases use action seconds. The timing part carries the reaction and dwell variations in their original order in the plan.

## @evidence contracts/development/design.md#principled-representation

The phase names distinguish reaction, turn and tracking and let callers attach a gaze part to the turn instant. A timing part reports the draws through ordinary plan composition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The response uses the existing phase and part contracts so callers can choose a base and a gaze track independently.

# src/authoring/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.orienting

## @evidence contracts/development/common.md#meaningful-documentation

An optional explicit duration clips reaction first and then the longest recruited turn. Tracking takes the remaining time. An uncued gaze can refuse a target outside the supplied field.

## @evidence contracts/development/implementation.md#principled-implementation

The turn takes the maximum of the recruited eye, head and trunk times. A cue contributes the reaction delay for its sense. Without an explicit duration, tracking keeps the authored variation's draw.

## @evidence contracts/development/implementation.md#efficient-algorithms

One entry measurement supplies the schedule for the three phases. Each needed variation is drawn once, and sampling the clock consumes those fixed lengths.

# src/authoring/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence contracts/development/common.md#meaningful-documentation

The roll's sign is relative to the named shoulder, defaulting to the left. The pose part adds neck and head angles over the supplied phase window.

## @evidence contracts/development/implementation.md#principled-implementation

The joint convention uses negative abduction for a leftward roll, and the sign reverses for a rightward roll. The existing cervical share divides the signed angle between the neck and head.

## @evidence contracts/development/implementation.md#efficient-algorithms

One fixed angle or variation draw supplies both joint tracks. The phase influence governs repeated samples without recalculating that split.
