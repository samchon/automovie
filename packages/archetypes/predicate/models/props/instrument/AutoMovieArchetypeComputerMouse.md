# src/models/props/instrument/AutoMovieArchetypeComputerMouse.ts#AutoMovieArchetypeComputerMouse.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two kinds are declared: a mouse with a lofted shell, two button plates that press and a wheel that turns, and a flat rounded pad. The wheel, the fingers and the palm take their places on the shell and the plates from the compiler's casts. The mouse is a wireless one without a cable.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Outline, plates, wheel and the pad's corners are inputs of the build with authored defaults. A relation keeps the wheel above the desk. Two constraints in `createMouseArchetype.ts`, that a click is shorter than its plate is thick and that the wheel leaves a button on each side, are particular to this model and leave when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The mouse cases turn the wheel clear of both buttons, keep each finger's place on its sloped plate and press one button without the other. Refusals keep a click shorter than its plate is thick, leave a button on each side of the wheel, lift the wheel off the desk and reject the measures of the other kind. A mouse and a pad of other sizes and builds are measured in `computerMouseCases.ts` and have not run yet.

- satisfied: false
