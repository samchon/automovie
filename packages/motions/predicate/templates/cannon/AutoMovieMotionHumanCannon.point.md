# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects the literal knob or hold operation fields from the authored kind using default screw and handspike points, without aiming the gun.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCannon.point` keeps its promise: Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation. The SDK cases `cannon-point-elevate` and `cannon-point-traverse` in `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` exercise the hand's `ready` to `strokeEnd` contact on the elevating screw or trail handspike, the recovery and the shared motion bounds of joint limits, clearance, continuity and determinism.
