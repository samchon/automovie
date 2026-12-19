# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects the literal knob or hold operation fields from the authored kind using default screw and handspike points, without aiming the gun.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.point: Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation. The SDK test file `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` plays the feature cases `cannon-point-elevate` and `cannon-point-traverse`. An average performer stands facing the stock field gun's elevating screw, or its trail handspike. After a 0.3 s stand, the performer plays `point`: a 30° screw turn, or a handspike touch held 0.3 s. Each case requires `ready`, `strokeEnd` and `relax` in order, and the right hand in contact with the gun from `ready` to `strokeEnd`.
