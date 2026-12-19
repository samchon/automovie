# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Joins a displaying actor's chain and a responding actor's chain at the prop display cue through src/internal/scene/scenePropCueResponse.ts#scenePropCueResponse for the authored cue, anchor and response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.propCueResponse delegates to scenePropCueResponse, which composes the two chain nodes and response declarations at the named cue; all timing and motion preparation stay with the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanScene.propCueResponse declares: Motion template combinator. Joins a displaying actor's chain and a responding actor's chain at the prop display cue through src/internal/scene/scenePropCueResponse.ts#scenePropCueResponse for the authored cue, anchor and response. The public SDK feature cases in packages/motions/src/executable/cases/feature/propCueFeatures.ts ("scene-prop-cue-fall", "scene-mounted-prop-display") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
