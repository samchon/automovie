# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The curves, the placements, the tree of each rig and the motion of each axis decide the links, the places and the bounds. `heldCurves.ts` reads them from a written motion and `solvedCurves.ts` from the pieces of a staging. `prepareTravel.ts` orders a holder before what it holds, `numberLinks.ts` numbers the links, and `varyLinks.ts` and `bendLinks.ts` add up the axes of a joint by whether they slide, swing or turn. The id of a body is read only to name it in a finding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- The way of a coordinate is the exact way of its cubic between its turning points, which are the roots of its rate. It comes from `cubicTravel` in geometry and is kept as a running sum at the knots in `trackCurve.ts`.
- The bounds of rates are those of the control values of a cubic, `curveVariation` and `attitudeVariation`, which the demand of a motion uses too.
- The turn of an attitude follows from the ways of its four numbers over their least length, and its second bound from the turning velocity of a quaternion that is brought to unit length after it is read. Both derivations stand beside their code, because no source was found that states them.

`wayOver.ts` widens a kept way by `2^-40` of the whole way of its component, which leaves a factor of about 80 over the rounding of the longest sums. It is a share and has no unit. Where the length of an attitude may come to 0, the answer is `Infinity`, so whoever proves a distance halves the span.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsLinkTravel.test.ts` moves rigs with four, six and no legs, an excavator, balls and slides on drawn curves. Sums of small steps never exceed the way of a link, and equal it for a joint of one axis. Second differences never exceed the bend, over spans with knots. Places are those of the player to the last bit, a repeated curve reads as if it were written out, and two bodies that ride on a third have no movement against it.

The refusals name an interval that ends before it begins, a number of no body, a body that changes its holder or is absent for a part of the interval, two movements of one body at one second, and holders in a circle. None of them has one tree of links with one movement.

Unproven: the tests are written and were not run yet. Repair: run them.

- satisfied: false
