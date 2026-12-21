# src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.jaw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Open the jaw or oscillate through the stated angle at the given chewing rate.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquineFace.jaw` converts `perMinute / 60` Hz and `degrees / 2` midpoint/amplitude for `chew` (or direct `degrees` for `open`/`yawn`) into `AutoMovieMotionLegged.act` `shakes` or `hold` keys without sampling jaw motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` (`FACE_ACTS` entries `jaw-chew` and `jaw-yawn`) compiles both `chew` (`6` deg at `47.1/min`) and `yawn` (`35` deg) as `leggedAct` plans on `HORSE` with positive durations.
