# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The body follows the route while each hanging prop takes its specified pose relative to the body.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pairs the custodyMove operands from hanging(props) with a travel base route bound to props.route from "start" to "arrive". Computes no load-dependent stride scaling, trunk counterbalance or foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.walkWithLoad requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
