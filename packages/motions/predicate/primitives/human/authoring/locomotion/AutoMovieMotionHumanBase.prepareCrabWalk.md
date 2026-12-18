# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareCrabWalk

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a crab walk on a clock reaching settled and end by declaring a chest-up crawl from start through settled and pairing it with settling and settled phase references for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds the crawl operation through the local crawl constructor from authored displacement, lead, backbend and height, then references that operation in literal clock phases; no crawl pose or duration is computed here, and the compiler resolves both.
