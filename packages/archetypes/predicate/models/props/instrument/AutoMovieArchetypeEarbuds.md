# src/models/props/instrument/AutoMovieArchetypeEarbuds.ts#AutoMovieArchetypeEarbuds.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An earbud is a round stem, a sphere and a soft tip turned toward the wearer's ear; its charging case is a hollow shell with two open pockets and a lid on a rear hinge. A tap on the bud is a place to touch without any moving part, and nothing holds the lid shut, because no joint can hold another. `createEarbudCase.ts` marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives every size and both masses. Neck, tip, wall, pocket and corners are inputs of the build with authored defaults, and the lid's angle is the author's travel. One constraint in `createEarbud.ts` and three in `createEarbudCase.ts` keep the stem in the head and the pockets in the shell. They are particular to these models and leave when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The earbud cases put the tip against the head and turn it to the proper side, keep the pocket open down to its floor and stand the open lid behind both pockets. A larger bud and a larger case of other builds are measured and have not run yet. Refusals cover pockets that meet, a pocket through its wall, a lid taller than its base and a lid past its stop.

- satisfied: false
