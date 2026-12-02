# src/motion/IAutoMovieMotionEvent.ts#IAutoMovieMotionEvent

## @evidence contracts/development/common.md#meaningful-documentation

The declaration specifies the event name and its elapsed seconds on the action's own clock. Both endpoints are valid. The scheduler uses the name for cuts and alignment and adds the placed action's start to locate the event on the film clock.

## @evidence contracts/development/design.md#principled-representation

The action establishes the event name and time together. Both fields are required. A time can name either endpoint or an interior second. The schedule cut reader checks the named event against the action's supplied duration before using it to end an entry.

## @evidence contracts/development/design.md#minimal-and-owned-surface

An action's local event supplies only its identity and elapsed time. The schedule creates a separate film cue when it places the action. A contact window has its own span contract, and an explicit fractional cut has its own ratio.
