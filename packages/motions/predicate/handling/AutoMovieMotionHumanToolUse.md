# src/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence contracts/development/implementation.md#principled-implementation

The tool's hand-local working face and grip define the placed wrist for each cycle. The tool follows the prepared contact point and normal while the current body supplies the shoulder and any existing supports. The reach finding compares the same wrist used by the cycle against the displayed shoulder and arm span, and identifies the requested work height.

## @evidence contracts/development/implementation.md#efficient-algorithms

The work point, authored normal and tool-local offsets are read during preparation. The fitted cycle and ordinary arm transport supply the playback tracks.
