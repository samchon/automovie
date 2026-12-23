# src/models/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A deck and a lid of equal plan are joined by a hinge along the rear edge, whose travel is the stated opening and ends with the lid on the deck. Keys, trackpad and palm rest are places on the deck; the power key alone presses.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Footprint, closed height and mass come from one catalogued laptop, and the lid's share of them from the author. An optional palm rest moves every key back by its own depth, and a limit keeps the trackpad no deeper than that strip. Nothing in `createLaptopArchetype.ts` states that strip and keys stay on the deck, so a strip too deep for it is accepted and the keys hang over the hinge. The repair is a declared relation that keeps parts on their support, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeLaptop.test.ts` closes the lid without moving a key and finds the trackpad only when the author states one. The laptop cases keep the palm rest in front of the keys and refuse a trackpad deeper than its strip.
