# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both grips move to the requested X and Z while the prop keeps its entry height and orientation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Wraps props.to into a zero-elevation world mark and builds a moveHeld operand with a proportional x/z target on the prop root plus left and right grip claims and fixed move and arrive phases. Computes no surface friction, tabletop clearance or arm IK.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.slideOnSurface requests this outcome. AutoMovieMotionHumanCarrying.remaining.test.ts requests program admission or missing-prop refusal. Displayed grip and support continuity still require playback verification.
