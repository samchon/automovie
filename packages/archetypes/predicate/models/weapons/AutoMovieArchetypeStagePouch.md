# src/models/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A cartridge box is a hollow leather box with a hinged flap. Inside stand the walled upper parts of its two tins, on whose floor the cartridges stand. At its back two loops take a waist belt and two a shoulder belt.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The 1841 manual gives the box's size, its tins and its limit of twenty places; a specimen states its own. How thick the leather and the flap are, how far it opens and what the box weighs come from the author, and the sheet and the loops are inputs with authored defaults. The compiler fills the listed places to the count, and reports walls that reach the tins and a flap that meets a loop, shut or open.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Named cases put the first, seventh and twentieth places 2.7 inches below the box's top and turn both hooks to the wearer. Counts of zero, twenty-one and two and a half are reported, as are a flap that cannot open and walls that leave the tins no room. A specimen's case reads its box, its loops and its open flap. The changed cases have not run in CI.

- satisfied: false
