# src/models/props/container/AutoMovieArchetypeBag.ts#AutoMovieArchetypeBag.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Every bag is a hollow shell. A tote is open at the top. A backpack, a suitcase and a briefcase open by a lid at the front, a toolbox, a handbag and a duffel by one at the top, and a load fills the hollow with its own mass. Soft walls and straps are stiff, a tote's of a measured cloth excepted, because no engine function lets a strap bend, and a shut zip does not hold the lid, because no joint holds another. `createBagArchetype.ts` and `declareBagShell.ts` mark these places. A handbag's and a duffel's handle stands on the lid and rises with it. The posts of a suitcase's pull bar pass through its top without a hole. Holes in `declareBagShell.ts` and straps that bend repair the rest.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Bars stand over the body by sums of the author's figures and the load is added to the empty mass in the declaration. Walls, seam, lid, straps, zip, pocket, pull bar and forks are inputs of the build with authored defaults for each kind. The constraints on the walls, on the space between a suitcase's wheels and on the length of a zip's pull are particular to this model. They leave `constrainBag` once a general check reports the same dimensions.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The luggage cases slide the zip on a suitcase and a tote, measure the gap behind a worn backpack's straps, open every closed kind and look into it, take a toolbox and a suitcase of an author's own size, carry a rucksack with 20 kg in it and report a bag too thin for its walls, wheels wider than the case and a pull longer than its place. Unit tests raise the handles by their clearance and report a bag whose size or weight nobody gave. These tests have not run since the source changed.

- satisfied: false
