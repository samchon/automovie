# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.swipeTouchscreen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared screen swipe from src/internal/everyday/everydaySwipeTouchscreen.ts#everydaySwipeTouchscreen for the fixed screen, endpoints and approach, duration and withdrawal, using the cited 0.2851 s default when absent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.swipeTouchscreen delegates to everydaySwipeTouchscreen, which emits the index-pad touch window, stroke and release declarations; the Motion compiler solves the reach and path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanEveryday.swipeTouchscreen` reaches a fixed screen, swipes along its width from `from` to `to` for the authored approach, duration and withdrawal, and keeps the entered stance while refusing an off-surface share; its test `stages approach, touch and withdrawal around the screen share` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` verifies touchIn before touchOut before withdrawn with touchOut decisive, the standing end, a longer duration extending the touch window, and the off-surface refusal.
