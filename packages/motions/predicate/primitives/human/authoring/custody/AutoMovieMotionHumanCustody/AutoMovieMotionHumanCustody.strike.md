# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a struck prop sent away by a surface or held tool toward a target, velocity or deflection; the Motion compiler solves the impact and resulting flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyStrike` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("strike sends a loose prop from where it lies at the impact ...") compiles a palm strike of a loose ball. It checks one launch of the ball at the impact instant from where it lies with the aimed velocity, a different velocity for a different aim, and the refusals of a held prop and of a dragged prop aimed at a target.
