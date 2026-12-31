# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.root

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A function with a sign change between two ends gives the argument where it vanishes. [findIllinoisRoot](../../../src/internal/numeric-search/findIllinoisRoot.ts) returns that argument, the last estimate at the limit of steps, or null without a sign change. It knows nothing of what the function measures. Human [turns a breast](../../../../human/src/internal/profile-loft/limb/aimHumanBreast.ts), [spans a nail](../../../../human/src/internal/profile-loft/limb/layHumanNail.ts) and [parts toes](../../../../human/src/internal/profile-loft/limb/partHumanToes.ts) with it. Geometry itself finds [the bend of a member](../../../src/internal/model-runtime/bendRate.ts) and [a point on a course](../../../src/internal/model-runtime/readCourseLine.ts) with the same kernel.

[Line 31](../../../src/geometry/curve/AutoMovieGeometryIllinois.test.ts#L31) covers three scales, reversed ends, a missing sign change and the limit. The case passed locally.

`src/geometry/curve/AutoMovieGeometryIllinois.test.ts#finds roots across scales and reports bracket, evaluation and limit refusals`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One number is returned. The estimate at the limit comes from the search itself, so the function is not read there again. No mesh or mass is requested or built.
- Shape construction: Not applicable. The operation holds no shape.
- Spatial queries: Not applicable. The argument is one number, and the sign change bounds it.
- Coupling: Not applicable. One equation in one unknown is solved.
- Numerical decisions: Applied. Every decision belongs to the detailed search. This function only selects from its outcome. An outcome without a sign change becomes null and is never an estimate.
- Approximation: Applied. A root found by its value has a residual within the caller's tolerance, and its argument lies within that tolerance divided by the least slope of the function near it. An estimate at the limit has no such bound. This function returns both as numbers, so a caller that must tell them apart uses the detailed search.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One search runs per call, and its outcome is read without a further evaluation. The function that the caller passes can change between calls, so nothing is kept from one to the next. A caller that knows a neighbouring root passes a closer pair of ends, as the turn of a breast does.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.search

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A function that may fail to give a value is searched for its zero, and the outcome tells a missing sign change, a failed value and the limit of steps apart. [searchIllinoisRoot](../../../src/internal/numeric-search/searchIllinoisRoot.ts) serves unrelated owners. Physics finds [the depth of a pressed contact](../../../../physics/src/internal/loose-simulation/pressDepth.ts) and reports which failure ended the solve. Human finds [the border of a shoulder's reach](../../../../human/src/internal/figure-rig/shoulderBorder.ts) and [its measured counterpart](../../../../human/src/internal/humanoid-rom/measureShoulderBorder.ts), and throws with the kind of failure.

[Line 8](../../../src/geometry/curve/AutoMovieGeometryIllinois.test.ts#L8) counts readings against bisection to the same residual, through the reduced function that runs this search. An [internal case](../../../src/internal/numeric-search/searchIllinoisRoot.test.ts) records which ends are read. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryIllinois.test.ts#bounds function readings against bisection at the same residual`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The function is read once at each end and once per step, so at most two times more than the limit of steps. A first end that meets the tolerance or has no value ends the search after one reading. No mesh or mass is requested or built.
- Shape construction: Not applicable. The operation holds no shape.
- Spatial queries: Not applicable. The argument is one number between two ends.
- Coupling: Not applicable. One equation in one unknown is solved.
- Numerical decisions: Applied. The signs at the two ends decide whether a search exists, and equal signs are refused. A step goes to the zero of the chord between the ends. An end that stays twice in a row counts with half its value, which is the Illinois rule and prevents a creeping end. A chord that rounds onto an end is replaced by one short step inward or by the middle, so every step lies strictly between the ends.
- Approximation: Applied. A value within the tolerance counts as zero. The outcome at the limit carries the last argument and what is left between the ends, and it is not a success. For a straight function the first step is the root up to rounding, so three readings suffice, while bisection needs about log2 of the width over the accuracy. A curved function converges faster than linearly near a simple root. No general count below bisection is claimed for a function of any form, and the caller's limit bounds the work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The values at both ends are kept and used by the first step, so the inner search does not read them again. Every later step keeps the value of the end that stays. The search holds no state after it returns, because the function can depend on anything the caller owns. A caller that already knows the value at an end answers that reading from it, as the contact and the shoulder's border do.

- satisfied: true
