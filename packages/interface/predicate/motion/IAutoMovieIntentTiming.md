# src/motion/IAutoMovieIntentTiming.ts#IAutoMovieIntentTiming

## @evidence contracts/development/common.md#meaningful-documentation

The timing law returns the full uncut duration in seconds and any events measured from the placed action's start. A contact names the first matching event in list order. Placement adds its film start to that event's second and keeps the contact when a cut ends exactly there. The omitted contact leaves no contact second on the entry.

## @evidence contracts/development/design.md#principled-representation

The timing law supplies a nonnegative duration and event times in its closed interval. `prepareHumanPlacedTiming` subtracts the motion's entry second from its end and from the retained events. `AutoMovieEngineSchedulePlace.prepareIntent` rejects a negative duration or a contact without a matching event. `AutoMovieEngineScheduleCut.prepareOf` range-checks a selected cut. The timing law owns the validity of other event times.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The law supplies local timing to both placement and cut resolution. Naming a contact reuses the event's second for both its film cue and its contact field. Placement builds the film cues and records the scheduled end, accounting for any explicit cut. `AutoMovieEngineScheduleWalk.readAnchor` uses the contact for unnamed alignment when it lies inside the realized interval and falls back to the entry start otherwise.
