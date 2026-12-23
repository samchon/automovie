# src/models/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A tube open upward, with a bottom and hooks for belt and strap, is declared. Arrows stand on the bottom at the slots between its walls.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author states length, diameter, mass and how many arrows it takes. Spreading that many slots over the bottom is a declared layout the compiler resolves. A constraint in `costume-fittings/drawHolster.ts` compares the diameter with two walls; it leaves once the compiler checks that parts at rest lie clear of one another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test opens the socket at the mouth, stands the slots on the bottom within the walls and hangs both hooks from the back, and another refuses missing sizes and counts of zero, a fraction or a negative number. A named case reads its height, its mouth and an arrow's place. One quiver is accepted; a second one with other sizes closes the gap.

- satisfied: false
