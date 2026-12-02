# src/composition/AutoMovieEngineScheduleCut.ts#AutoMovieEngineScheduleCut.prepareOf

## @evidence contracts/development/common.md#meaningful-documentation

Prepare a reader for the intent's tagged cut. Its inputs are the law's full timing, the film start and the current law context. It returns a share and elapsed action seconds, with an event label for a named cut. An omitted cut or a proximity law that finds no crossing returns `undefined`. The reader reports a missing law, source, event or occurrence and refuses a cut outside the action.

## @evidence contracts/development/implementation.md#principled-implementation

Share and proximity cuts multiply their ratio by the full duration. A local event uses the first matching timing event directly. An anchor event selects the occurrence in source order, starting at zero by default, then subtracts the action's film start. `AutoMovieEngineScheduleWalk.instants` supplies film cues from played anchor events or tracks. Event cuts divide their elapsed time by duration, using zero as the ratio for zero duration. Inclusive checks on both ratio and elapsed time admit exact endpoints and require a zero-duration cut to occur at its start.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation captures the cut variant and its error context once. An omitted cut needs no lookup, and an explicit share uses constant arithmetic. Local event cuts scan until the first match and enumerate alternative names on failure. Anchor cuts read the live source because earlier entries and their realized ends become known during placement. The walk scans for the anchor and filters its events, then resolves the occurrence and builds distinct diagnostic names by repeated list searches. The proximity branch calls the production law once per placement.
