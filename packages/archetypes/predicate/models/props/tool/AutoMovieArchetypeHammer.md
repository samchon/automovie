# src/models/props/tool/AutoMovieArchetypeHammer.ts#AutoMovieArchetypeHammer.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hammer is a round handle under a head that brings its own weight: a striking block with a split claw behind it, with a ball on a neck, or alone. The compiler shares the head's weight among its parts by volume, leaves the remainder to the handle and derives the swing's inertia.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length, grip and both weights belong to the author. The head is 30 mm high, 28 mm wide and 110 mm long, and claw or ball take 35 parts in a hundred of it, where the author states nothing else; these are authored sizes. The claw's two arms bend down and thin toward their ends by fixed shares of the head's height and width.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The head sits across the handle's top and outweighs it, and the face looks forward from the head's front end. `AutoMovieArchetypeHammer.test.ts` builds the three heads at the reference sizes and at an author's, measures span and weight, drops a line between the arms of the claw and through each of them, and reports four misfits. It is written and not run.

- satisfied: false
