# src/models/vehicles/air/AutoMovieArchetypeHelicopter.ts#AutoMovieArchetypeHelicopter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cabin, tail boom and fin are solid hulls over two skids, with a main and a tail rotor that turn apart from each other. No gearing ties the two rotors, and the blades neither droop nor change pitch.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The tail rotor's place follows from the certified overall length, which runs from one disc's rim to the other's. Every other proportion of the body is a share that the author states, applied to length, height or width.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The helicopter case tops the rotor hub at 3.28 m and finds the two axes upright and across. A unit test checks that each blade reaches the rim of its disc and that the discs together span 11.66 m. Skids without a radius are reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
