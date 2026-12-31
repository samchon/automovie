# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.kinds

[Public definition](../../src/validation/AutoMovieGeometryAffordanceArticulation.ts).

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the list of the joint kinds whose travel moves parts, [ARTICULATION_KINDS](../../src/internal/affordance-admission/ARTICULATION_KINDS.ts).

The function takes no input and returns the names as data. The interface declares them only as a type, which cannot be listed while a program runs. The list stands beside `surfaceCarrier`, which reads the joints of these kinds, and no other source repeats it. It holds every kind that `AutoMovieModelJointKind` declares and names no model or object. How a joint moves stays with Kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function copies the short constant list and does nothing else.
- Shape construction: Inapplicable to names.
- Spatial queries: Inapplicable to names.
- Coupling: Inapplicable to a constant.
- Numerical decisions: Inapplicable to names.
- Approximation: Inapplicable to an exact list. Its element type is `AutoMovieModelJointKind`, so a name outside the declared kinds does not compile.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every call returns a new array, so a caller's change reaches neither the constant nor another caller. Nothing is prepared or kept.

The [aliasing case](../../src/validation/AutoMovieGeometryAffordanceArticulation.test.ts) has not run on this revision.

- satisfied: true

# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.surfaceCarrier

[Public definition](../../src/validation/AutoMovieGeometryAffordanceArticulation.ts).

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the rule that finds the rigid part of a model that carries an articulated surface, in [surfaceCarrier.ts](../../src/internal/affordance-admission/surfaceCarrier.ts). It reads only the declared joints and parts, so a door, a drawer and a lid take the same path. Render calls it in `packages/render/src/internal/surface-graphics/prepare.ts` to find the part that a surface graphic moves with.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function returns the one carrier. It computes no pose and copies no part.
- Shape construction: Inapplicable to a search by name.
- Spatial queries: Inapplicable to a search by name.
- Coupling: The joint is found first, and it limits the part that is accepted.
- Numerical decisions: Inapplicable to names.
- Approximation: Inapplicable. Names are compared exactly. The answer is undefined for a missing or repeated joint or part, a part that the joint does not drive, several driven parts without a `materialPart`, and a part that a bone, a skin or morph targets move.

One request scans the joints once and the parts at most once, and each scan stops at a second match. The cases for unique, ambiguous and deformable carriers have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing, so an edited joint or part is read as it stands at the call. Render asks once per surface graphic while it prepares, not for each drawn frame, so an index over the parts would not be read again.

- satisfied: true
