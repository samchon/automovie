# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends the mount, ride and display plays to a performer's chain through src/internal/scene/sceneMountedPropDisplay.ts#sceneMountedPropDisplay for the authored props and anchor, returning the updated chain or a channel-claim finding.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.mountedPropDisplay calls sceneMountedPropDisplay, which appends template intents to the chain and reports claim conflicts as data; the Motion compiler prepares the film later and no display motion is computed here.
