# src/models/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A cartridge box is a hollow leather box with a hinged flap, belt and strap hooks, and the floor of its tins' upper parts inside, on which the cartridges stand. The sheet-metal sides between the tins are not drawn, and belt and strap take hold of the same loops. A wall between the tins and a pair of loops for each strap in `costume-fittings/declareCartridgeBox.ts` add them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The 1841 manual gives the box's size and its limit of twenty places. How thick the leather and the flap are, how far it opens and what the box weighs come from the author. `declareCartridgeBox.ts` still cuts its list of places to the number of `slots` in TypeScript, because no declaration lets a site depend on a count; a condition on `slots`, or a repeat over listed places, replaces that line.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Named cases put the first, seventh and twentieth places 2.7 inches below the box's top and turn both hooks to the wearer. Counts of zero, twenty-one and two and a half are refused, as are a flap that cannot open and walls that leave the tins no room.

- satisfied: true
