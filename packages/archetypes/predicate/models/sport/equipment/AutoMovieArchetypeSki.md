# src/models/sport/equipment/AutoMovieArchetypeSki.ts#AutoMovieArchetypeSki.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One body runs from a turned-up tip over a waist raised by the camber to the tail, narrowest under the boot. A toe and a heel piece stand on it as far apart as the boot's sole is long, and the base and both edges are places of their own.

What is missing: the ski is stiff, so its camber does not flatten under a skier and its edge does not bend into a turn, and the binding neither opens nor lets go. A bar that yields and a joint for the heel piece in `declareSki.ts` repair this.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The four listed lengths share the one shape their maker lists, and an author may state any of its measures or a length of the ski's own. The ski weighs a stated mass for each metre, from the one length whose weight is listed, unless its author weighs it.

What is hidden: `halfway` in `declareSki.ts` works out a point of the sidecut and of the camber as three quarters of one measure and a quarter of another, which is the middle of a parabola. A smooth curve through named sections in the engine's loft replaces it. Three rows in `createSkiArchetype.ts` keep the binding on the ski by sums of sizes, until a relation reads one stretch of a bent body.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The 163 cm size is measured at its length and weight with the boot's place the maker's twenty millimetres behind the middle. A short ski of an author's sizes is measured along, across the tip and up to it, with the boot's sole between the two pieces and an edge on either side. Seven skis are reported, among them a listed size given another length.

What is unproven: `glidingCases.ts` has not run since the ski became one curved body; a run that passes repairs this section.

- satisfied: false
