# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyLoose` operation built from the loosed prop, line, speed and hand data.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"tool, prepareCarry and loose declare wielded sites, upright carry and own-line release"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.loose`, verifies `type: "custodyLoose"` and `speed: 40`, and admits it through `AutoMovieCompiler.motion.program`. Played projectile release is exercised in archery feature cases rather than this unit test.
