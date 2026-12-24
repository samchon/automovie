# src/models/architecture/building/AutoMovieArchetypeGate.ts#AutoMovieArchetypeGate.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A turnstile is one cabinet with a leaning hub whose three arms turn with it, so that one always lies across the lane. A speed gate is two cabinets with a wing each, which swings either way on a post beside its cabinet. Neither holds its barrier until a ticket is read; `building-openings/declareGate.ts` can state that when a joint can lock another.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each cabinet stands half the passage from the lane's middle, and a wing is that half less its post's radius and half the gap between the two. The passage comes from one of the maker's lanes, named by the author or drawn by the seed, or from the author's own measure. Hub, post, gap and the wing's foot are inputs with a default.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The opening cases put the cabinet's inner face at half the passage and leave the stated gap between the two wings. They open both wings beside their cabinets, turn the hub a third until the next arm lies level, and build a turnstile at an author's own sizes. `openingModels.test.ts` draws the published lane widths and requires a wing's thickness on the speed gate alone. These tests have not run since the source changed.

- satisfied: false
