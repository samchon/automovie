# src/models/sport/field/AutoMovieArchetypePoolWater.ts#AutoMovieArchetypePoolWater.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Pool water is a flat, see-through sheet and nothing more. It has no physics, waves or depth; what floats or drags in it is declared by the scene.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The only two figures are the author's width and length, and the sheet is centred on them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests lay the sheet level at zero with those spans, face every triangle up, keep it translucent and report a span that is not positive. No mass or contact is promised, so none is tested. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
