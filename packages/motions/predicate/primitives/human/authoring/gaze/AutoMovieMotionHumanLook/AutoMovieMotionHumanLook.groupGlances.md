# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Builds an IAutoMovieMotionGazeAlternation declaration with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening; the Motion compiler evaluates gaze.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLook.groupGlances constructs span records from the caller's turns and the cited dwell table in place, calling no helper; the values are declaration data for the compiler rather than computed gaze poses.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLook.groupGlances declares: Builds an IAutoMovieMotionGazeAlternation with one span per turn, speaker and listener dwell targets, cited Acarturk et al. means and Kendon turn opening. The public SDK test packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.test.ts ("groupGlances has speakers look at the addressee and listeners at the speaker") calls groupGlances for a two-turn conversation, checks each speaker dwells on the addressee then a normalized aside direction distribution while each listener dwells on the speaker then a diagonal aside, and checks the first dwell mean exceeds the aside mean while the listener's speaker dwell mean exceeds the speaker's addressee dwell mean.
