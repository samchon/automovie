# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.scoop

## @evidence contracts/development/common.md#meaningful-documentation

The spoon is held at entry. Poses use the authored course frame and the loading and lift durations are in seconds.

## @evidence contracts/development/implementation.md#principled-implementation

The named loading and lift phases key a single custody move at the three authored poses. The entered support and spoon grip continue through both phases.

## @evidence contracts/development/implementation.md#efficient-algorithms

The shared custody command prepares the arm fit and course once for those keys. Playback samples its prepared tracks.

# src/tasks/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.IScoop

## @evidence contracts/development/common.md#meaningful-documentation

The subject identifies a held spoon. The rigid poses describe that same spoon in an independent frame and the two durations use seconds.

## @evidence contracts/development/design.md#principled-representation

The three required transforms establish the entry, loading and lift keys. Positive lengths and custody are admitted by the phase and custody owners.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract supplies only the held subject, the entered hand and the authored course. It reuses rigid poses and a frame target and lets the scene bind the resulting cue to its food.
