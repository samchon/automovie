# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The load shares the route clock. Its attitude follows the box keys or stays upright for a tray.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects play name ("carryBox" or "carryTray") and orientation ("hand" or "upright") from props.type, forwarding { type: "world", transform: props.arrival } and props.route to move with policy.decisive at "arrive". Computes no loaded gait speed, spine lean or hand-pose interpolation.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.carry requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
