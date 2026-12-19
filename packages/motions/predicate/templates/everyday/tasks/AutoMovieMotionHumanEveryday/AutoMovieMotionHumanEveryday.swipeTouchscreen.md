# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.swipeTouchscreen

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared screen swipe from src/internal/everyday/everydaySwipeTouchscreen.ts#everydaySwipeTouchscreen for the fixed screen, endpoints and approach, duration and withdrawal, using the cited 0.2851 s default when absent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.swipeTouchscreen delegates to everydaySwipeTouchscreen, which emits the index-pad touch window, stroke and release declarations; the Motion compiler solves the reach and path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanEveryday.swipeTouchscreen declares reaching a fixed screen and swiping along its local X axis with the entered hand, approach and withdrawal seconds and the touch window; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.
