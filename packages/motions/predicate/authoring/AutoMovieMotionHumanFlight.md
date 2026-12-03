# src/authoring/AutoMovieMotionHumanFlight.ts#AutoMovieMotionHumanFlight.arc

## @evidence contracts/development/common.md#meaningful-documentation

The command describes the ballistic root window, its attitude reads and landing check, and the airborne state a whole-action free flight supplies to the next action.

## @evidence contracts/development/implementation.md#principled-implementation

The position encodes constant acceleration with the selected take-off velocity. A whole-action arc under positive gravity with an explicit velocity and no named landing has no receiving support at its end. The airborne base allows the next action to read the displayed incoming rate and plant its feet at touchdown. A zero-gravity coast, an arc whose velocity comes from the underlying endpoints and an arc ending within the action let the receiving part supply its base.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation writes the ballistic coefficients and determines the terminal base from already resolved instants and inputs. Playback uses the existing prepared root track without additional sampling or fitting.
