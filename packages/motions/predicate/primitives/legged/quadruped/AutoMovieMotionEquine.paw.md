# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Alternate forward and rear reaches of the specified fore hoof.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionEquine.paw` emits an `alternating` program via `AutoMovieMotionLegged.act` toggling one unloaded forelimb between rest-frame reaches `+props.ahead` and `-props.behind` for `props.strokes` cycles without computing scrape curves.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Test suite `AutoMovieMotionEquine.test.ts` builds `AutoMovieMotionEquine.paw({ ...sided(), strokes: 2, ahead: 0.12, behind: 0.08 })` in `EQUINE_ACTS`, checks its `leggedAct` type and compiles a positive-duration rig plan on `HORSE`.
