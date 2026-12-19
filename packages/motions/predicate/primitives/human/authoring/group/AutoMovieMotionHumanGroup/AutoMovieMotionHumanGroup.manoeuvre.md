# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.manoeuvre

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns member frames from src/internal/group/groupManoeuvre.ts#groupManoeuvre, declaring the drill rule, formations, gait and cited wheel/interval data for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.manoeuvre delegates to groupManoeuvre, which resolves HUMAN_MANOEUVRES data and passes formation frames through declareGroupFrames and declareGroupWalker declarations without solving paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.manoeuvre declares: Returns member frames from src/internal/group/groupManoeuvre.ts#groupManoeuvre, declaring the drill rule, formations, gait and cited wheel/interval data for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
