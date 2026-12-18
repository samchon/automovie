# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence ../../../../../src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

Motion template for pull-ups and chin-ups. It chooses the grip width and top posture from `BAR_POSES` and calls the local `overhead`, which states two grip contacts offset half the width each way along the bar. The signed half spans come from `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure`. `packages/motions/src/internal/exercise-bar/barSet.ts#barSet` declares the mount, one `top` and `bottom` event per repetition and the drop as `AutoMovieMotionHumanBase.support` keys and foot contacts, composed by `performLayered`. Angles and seconds are provisional; the compiler computes the hanging body.
