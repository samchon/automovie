# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.swipeTouchscreen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared screen swipe from src/internal/everyday/everydaySwipeTouchscreen.ts#everydaySwipeTouchscreen for the fixed screen, endpoints and approach, duration and withdrawal, using the cited 0.2851 s default when absent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.swipeTouchscreen delegates to everydaySwipeTouchscreen, which emits the index-pad touch window, stroke and release declarations; the Motion compiler solves the reach and path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `stages approach, touch and withdrawal around the screen share` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` drives `AutoMovieMotionHumanEveryday.swipeTouchscreen` on a tilted surface prop, verifying touchIn before touchOut before withdrawn on the authored approach/duration/withdraw intervals with touchOut decisive, the standing end, a longer duration lengthening the touch window, and a screen share beyond the surface refused.
