# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence ../../../../../src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

Motion template for knee raises under an overhead bar. The overhead grips take their lateral offsets from the span service of `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`. It builds a repetition with the local `knees` helper (events `raised` and `lowered`, one second each way, from the `hang` to the `hangKnees` posture) and passes it to `overhead` with a 0.6 m grip. `barSet` turns it into support keys composed by `performLayered`, and the compiler solves the body under the grips.
