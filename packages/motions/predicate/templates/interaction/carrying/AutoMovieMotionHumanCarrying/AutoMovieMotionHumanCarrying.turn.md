# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both grip sites stay occupied while the performer steps around the entry root to the new heading.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Pairs a both-hand custodyCarry operand with a travel base route targeting { type: "root" } and { type: "yaw", yaw: props.facing } across fixed move and arrive phases. Computes no pivot stepping, foot rotation angles or carried-load inertia.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.turn requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
