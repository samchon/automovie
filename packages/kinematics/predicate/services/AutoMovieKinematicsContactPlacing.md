# src/services/AutoMovieKinematicsContactPlacing.ts#AutoMovieKinematicsContactPlacing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[placeContacts](../../src/internal/contact-placing/placeContacts.ts) chooses the values of the directions that a relation lets rest. Stated values and contacts in which a body begins are settled first. The others follow in the order of their statements, each beside what is settled. A contact that goes on under another statement keeps its place. No branch names a motion, action, character or rig.

`AutoMovieKinematicsReach.bound` supplies how far a chain reaches. [placeContact](../../src/internal/contact-placing/placeContact.ts) chooses one place inside the outline, the reach and the free ground. The place is searched only for a direction that the declaration lets rest.

`src/services/AutoMovieKinematicsContactPlacing.test.ts` covers a trotting horse, a six-legged rig and a crane arm. These cases mark the limits.

- `a body that begins on its ground stays where it stands, also under the next statement`
- `a hollow outline keeps an end on one of its parts, by the least way`
- `waits for the reach of chains: a carrier is refused above the speed that both ends of a contact allow`
- `waits for the reach of chains: a ground without room for both lets them stand on each other and tells it`

An earlier check found a sliding foot 35.92 mm off the floor, because its declaration in Motions slid along the tilted shank. Motions owns that declaration, and the check has no later result here. A focused run passed the new terrain edge and hole cases at 0 and 90 degrees, the hollow outline, neighbour retention and the existing border and occupancy controls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without a resting direction the answer is empty. A caller can ask for some relations alone. The case `a step retains a continuing chain and its occupied neighbour across the join, but not a later visit` covers such a request. It does not count the skipped work.
- Direct calculation: reviewed and applied. [startContact](../../src/internal/contact-placing/startContact.ts) reads the place of a contact in which a body begins. [nearestPlace](../../src/internal/contact-placing/nearestPlace.ts) tests the requested place, projections onto boundary lines and circles, and their intersections. These candidates cover the nearest point of the represented region. Whether the representation admits every feasible pad placement depends on the decomposition described below.
- Solving: reviewed and applied. The unknowns are the place of a contact on its surface and its heading. No pose is solved and nothing is simulated.
- Decomposition: reviewed and applied. Contacts that share no time do not depend on each other. [indexContacts](../../src/internal/contact-placing/indexContacts.ts) gives only those that overlap. Contacts that do overlap are placed one after the other, so an earlier one never gives way to a later one. The public contract states this order.
- Bounds: reviewed and applied. The outline, the reach of the chain at the begin and at the end, and the taken ground bound a place. A request that they exclude is reported as missed or in conflict.
  - [choosePlace](../../src/internal/contact-placing/choosePlace.ts) projects the world boundary and holes of a terrain into the supporting plane at the chosen height. The outer border is inset by the turned pad. Each hole excludes the sum of its convex parts with the reflected parts of the pad, even when all corners are outside the hole. A fallback to the origin keeps the hole interiors excluded. A vertical supporting plane gives an undecided warning. Across a concave outer border this search can miss a pad that straddles two triangles, since it asks one convex part to contain the whole pad.
- Simplification: reviewed and applied. Contacts are joined through their end second and a signature of their frames instead of comparing all pairs. The directions and the sides of a contact are found once and serve both the place at the begin and the chosen one. No timing exists for the present source.
- Approximation: reviewed and not applicable. No curve is fitted. A place counts as allowed within `1e-12` of the greatest length, which is rounding. The cases `no allowed point of a grid is nearer, and no answer lies outside` and `no free point of a grid is nearer with taken areas, and no answer lies in one of them` in `src/internal/contact-placing/nearestPlace.test.ts` compare it with a grid. The reach between the begin and the end of a contact is not a promise of this operation. The pose solve and its audit judge it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[placeContacts](../../src/internal/contact-placing/placeContacts.ts) indexes overlapping spans on each fixed supporting link. Both orientations of a relation can name that link. [listTaken](../../src/internal/contact-placing/listTaken.ts) still checks plane alignment and the moving chain, in original placement order. [readOutline](../../src/internal/contact-placing/readOutline.ts) retains local outlines by frame and distance tolerance for the call. Projection of world terrain uses the current supporting pose each time. [placeLinks](../../src/internal/contact-placing/placeLinks.ts) reuses a successful placement only for the same body, signed second, ordered links and chain of holders. The cycle check precedes reuse.

One call shares the lists of directions, the index of times and one weigher of rigs, and keeps nothing afterwards. The weigher lies in [IContactSource](../../src/internal/contact-placing/IContactSource.ts) and not in the public arguments, so the recorded question holds no function. It weighs a rig only where a frame reads a common mass. A mass that is assumed is told by the statement whose frame reads it and not here.

[prepareRestingValues](../../src/internal/mass-movement/prepareRestingValues.ts) asks once for the connected neighbourhood of a contact and hands the kept values with their findings to every reader of its phase. The [compiler](../../../compiler/src/internal/staging-compilation/registerPasses.ts) records the pass and recalls a question with equal inputs under its name.

The answer and findings follow staging order. `src/services/AutoMovieKinematicsContactPlacing.test.ts#a step retains a continuing chain and its occupied neighbour across the join, but not a later visit` compares an edit and its restoration with a fresh placement. This comparison does not count the work saved. Contacts are placed before the motion is written, and playback does not place any. There is no global cache.

- satisfied: true
