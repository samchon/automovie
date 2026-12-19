# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends the mount, ride and display plays to a performer's chain through src/internal/scene/sceneMountedPropDisplay.ts#sceneMountedPropDisplay for the authored props and anchor, returning the updated chain or a channel-claim finding.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.mountedPropDisplay calls sceneMountedPropDisplay, which appends template intents to the chain and reports claim conflicts as data; the Motion compiler prepares the film later and no display motion is computed here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanScene.mountedPropDisplay declares: Motion template combinator. Appends the mount, ride and display plays to a performer's chain through src/internal/scene/sceneMountedPropDisplay.ts#sceneMountedPropDisplay for the authored props and anchor, returning the updated chain or a channel-claim The public SDK feature cases in packages/motions/src/executable/cases/feature/propCueFeatures.ts ("scene-prop-cue-fall", "scene-mounted-prop-display") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
