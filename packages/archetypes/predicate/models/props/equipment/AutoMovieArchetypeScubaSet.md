# src/models/props/equipment/AutoMovieArchetypeScubaSet.ts#AutoMovieArchetypeScubaSet.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A cylinder hangs on a jacket by a plate, carries a valve and a first stage, and a hose leads over the right shoulder to the second stage before the mouth. Relations ask the compiler to keep the hose off the cylinder and the jacket. The jacket has no strap round the diver.

What is missing: the hose is three stiff bars, so the second stage cannot leave its place. A hose that bends between two parts in the engine replaces them, at the `@todo` in `createScubaSetArchetype.ts`.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The author gives the cylinder and the whole mass, and may give the size of every other part and the mouth's place, which are authored figures otherwise. The plate reaches a quarter of the cylinder's diameter past its near side, so that it holds the round wall.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The jacket's inside meets the diver its own depth before the plate, the mouth takes the second stage's back, and every piece touches the next from the jacket to the mouth. A small set with every size stated keeps this, and a hose through its jacket, a valve wider than its cylinder and a hose of no thickness are reported.

What is unproven: the scuba cases in `divingCases.ts` have not run since the hose, valve and second stage were added. A passing run repairs this section.

- satisfied: false
