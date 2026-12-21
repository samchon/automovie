# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryTray

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The tray remains upright while the route and the prop path reach arrival together.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to carry with type set to "tray" so moveHeld locks orientation to "upright" along props.route toward props.arrival. Computes no tray leveling stabilization, wrist torque balancing or step cadence.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carryTray requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
