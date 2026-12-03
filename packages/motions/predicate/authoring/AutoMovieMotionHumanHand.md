# src/authoring/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.measureVoice

## @evidence contracts/development/common.md#meaningful-documentation

The hand and site are reported in score order. The duration uses the first onset as origin and the end uses the score origin. Both share the latest release or key return.

## @evidence contracts/development/implementation.md#principled-implementation

The assignments follow the declared notes, sites and occupancy. The score's release boundary includes authored return times. An initial rest therefore changes the reported score end without becoming part of the duration between onset and release.

## @evidence contracts/development/implementation.md#efficient-algorithms

The measurement collects the release boundary along with the voicing. Reporting the absolute end uses the existing value and does not repeat the assignment or time calculation.
