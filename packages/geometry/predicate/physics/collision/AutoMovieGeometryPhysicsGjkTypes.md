# src/physics/collision/AutoMovieGeometryPhysicsGjkTypes.ts#AutoMovieGeometryPhysicsGjkTypes.IAdmittedQueries.admit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The public [convex bound reader](../../../src/internal/physical-shape/gjk/preparePhysicalShapeGjk.ts) passes each declaration's ordered core vertices and widening radius to the same admission. The only alternate representation is an already packed xyz array. A coordinate count, the radius and availability of that array decide admission.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[Admission and packing](../../../src/internal/physical-shape/gjk/preparePhysicalShapeGjkAdmitted.ts) implement the point-set representation used for [Gilbert, Johnson and Keerthi's convex distance procedure](https://graphics.stanford.edu/courses/cs164-09-spring/Handouts/paper_GJKoriginal.pdf). A core needs a support point, so an empty list or empty packet has no admission. The closed widening ball requires radius ≥ 0 m. A rejected radius yields undefined. The pack stores three binary64 coordinates per vertex in declaration order, without a tolerance or an iteration budget. The caller must keep the borrowed coordinates fixed. Admission alone does not certify their finiteness.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The public bounds test](../../../src/physics/dynamics/AutoMovieGeometryPhysics.test.ts) sends a singleton and an interval core into both operand slots, independently varying the axis and scale. At each scale an empty list and a negative radius in either slot produce the full unresolved interval. A valid query following each rejected pair still agrees with its initial bound. [The admission tests](../../../src/internal/physical-shape/gjk/preparePhysicalShapeGjkAdmitted.test.ts) also check packing separately from support evaluation.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicsGjkTypes.ts#AutoMovieGeometryPhysicsGjkTypes.IAdmittedQueries.query

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The query](../../../src/internal/physical-shape/gjk/preparePhysicalShapeGjkAdmitted.ts) consumes two coordinate packets in the same frame, their radii, an optional separating direction and the caller's floor. The reader owns reusable support buffers. A nested read obtains separate working storage. Only a proved direction escapes in the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[The certificate](../../../src/internal/physical-shape/gjk/certifyGjkDistance.ts) encloses the distance to the Minkowski difference using [GJK](https://graphics.stanford.edu/courses/cs164-09-spring/Handouts/paper_GJKoriginal.pdf). A supporting plane bounds separation from below and a feasible convex combination bounds it from above. Directed rounding includes both radii. Two singleton cores need no reduction. Four vertices span a simplex in three dimensions. Component exponents −450 through 450 leave room for binary64 squares and sums. Outside that range the norm uses interval scaling. The [weld scale](../../../src/internal/mesh-topology/weldDistance.ts) of 1e−12 times coordinate reach in metres stops refinement without replacing either certified endpoint. A settled floor, a stalled reduction, membership or a nonrepresentable direction ends the search with its accumulated bounds. Missing admissions or crossed endpoints give the whole real line. A positive lower certificate can supply a fresh axis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[Public signed bounds](../../../src/physics/dynamics/AutoMovieGeometryPhysics.test.ts) compare against an axial projection inside a segment and the corresponding point core. At scales 1/64, 1 and 128 the expected gaps are twice the scale or minus the scale. Each case varies x, y and z, operand order, both seed signs, a missing seed and the clearance floor. The test requires enclosure, the correct sign, no separating axis for overlap, and an unresolved pair for rejected input. It rechecks the original pair after the other reads.

- satisfied: true
