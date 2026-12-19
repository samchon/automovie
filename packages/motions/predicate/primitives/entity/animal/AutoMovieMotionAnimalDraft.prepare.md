# src/primitives/entity/animal/AutoMovieMotionAnimalDraft.ts#AutoMovieMotionAnimalDraft.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement whose leader guide references the legged animal and hitch site; the compiler derives the cart from the animal's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the animal props into a legged leader reference and names the site; no cart pose, hitch transform or travel value is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionAnimalDraft.prepare: Returns a vehicle movement whose leader guide references the legged animal and hitch site; the compiler derives the cart from the animal's motion. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionAnimalDraft.test.ts` ("a draft cart stays on the walking ox") exercises `AutoMovieMotionAnimalDraft.prepare` directly and asserts that a draft cart stays on the walking ox.
