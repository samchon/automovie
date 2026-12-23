# src/models/gym/AutoMovieArchetypeTrampoline.ts#AutoMovieArchetypeTrampoline.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A bed hangs level inside a frame of four rails and four legs, held by a row of springs along each side.

What is missing: the bed is a stiff plate and the springs do not stretch, so the model throws nobody. The part `bed` in `declareTrampoline.ts` waits for the engine's sheet held by springs, as its tag there says.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rule's margin runs to the outside of the rail, so a rail's axis lies one radius short of it. Rails run from leg to leg, and the springs share each side of the bed evenly by the author's count.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test keeps the frame 2.91 by 5.05 m outside for a thin rail and for a thick one, with the bed at 1.155 m. Another follows every spring from the bed to its rail. The gym case measures the bed.

What is unproven: the test of the springs in `gymMechanisms.test.ts` failed and has not run since their hooks took hold of the bed; a run that passes repairs this section.

- satisfied: false
