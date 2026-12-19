# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Selects the literal knob or hold operation fields from the authored kind using default screw and handspike points, without aiming the gun.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCannon.point: Composes either a knob turn of the elevating screw or a held handspike touch to traverse the piece; the compiler solves the reach and operation. The public SDK test `packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.test.ts` ("cannon-point-${kind}", kind `elevate`) exercises `AutoMovieMotionHumanCannon.point` through the compiled cannon feature case.
