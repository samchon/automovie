# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Only the first response waits for the chosen speaker cue. Stillness, gaze and acknowledgment retain separate scores.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.respond binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Only the first response waits for the chosen speaker cue. Stillness, gaze and acknowledgment retain separate scores. The public SDK feature cases in packages/motions/src/executable/cases/feature/sceneFeatures.ts ("scene-respond-look", "scene-respond-still", "scene-clear-mug") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
