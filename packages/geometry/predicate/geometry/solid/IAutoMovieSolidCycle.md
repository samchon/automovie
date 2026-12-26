# src/geometry/solid/IAutoMovieSolidCycle.ts#IAutoMovieSolidCycle.ICycle.along

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The winding reader](../../../src/internal/solid-cycle/solidCycleRead.ts) asks the declared station function for the native phase of each crossing. The two stored endpoints decide whether the curve still applies. The start or end flag selects the retained inequality. [A parent cut](../../../src/internal/solid-construction/readSplitParentCycle.ts) supplies its own station function.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[Franklin's crossing parity rule](https://www.wrfranklin.org/Research/Short_Notes/pnpoly.html) uses a half-open ray interval so a shared vertex counts once. [The periodic reader](../../../src/internal/solid-cycle/solidCycleWindingCrossings.ts) lifts a segment by whole chart periods, defaulting to one turn of 2π radians. Both endpoint stations must match exactly before the curve replaces interpolation. [The index](../../../src/internal/solid-cycle/solidCyclePhaseIndex.ts) uses one bucket per edge on the two central turns and at most six offsets per edge on average, matching the six scalars of a stored segment. An unsafe turn number, a table beyond 32-bit offsets or excess references leaves the ordered scan. An unavailable endpoint or crossing stops evaluation with that finding and earlier warnings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The winding-span tests](../../../src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts) compare a quadratic cut at scales 0.25 and 8 with an edited chord. Both retained directions and phases 1, −5 and 7 on a period of 6 separate exact evaluation from interpolation. A linear cut records every phase. The test requires preparation to report a refused endpoint, an ordinary read to report an unavailable crossing and subsequent reads to evaluate only their own crossing. Warning order follows actual reads.

- satisfied: true

# src/geometry/solid/IAutoMovieSolidCycle.ts#IAutoMovieSolidCycle.IExact.across

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The crossing dispatcher](../../../src/internal/solid-body/solidBodyMergeAtlas.ts) takes the owner of the selected segment. The two [cut](../../../src/internal/solid-construction/readSplitParentCycle.ts) and [band](../../../src/internal/solid-construction/readSplitBandCycle.ts) directions use a segment share, its ordered chart endpoints, the destination index and the declared cut function.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[Affine phase interpolation](../../../src/internal/solid-construction/mapNeighbourPhase.ts) maps the directed unit share to the neighbouring chart. A parent cut lands at band station zero. The reverse direction evaluates the parent's cut there or stays at the adjoining band's start. A missing parent neighbour returns a construction error. These split readers do not establish a derivation or coordinate range for every merge correspondence. The other producers in [body merge](../../../src/internal/solid-body/solidBodyMergeMerge.ts) need the same accounting.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The intact owner test](../../../src/geometry/solid/AutoMovieGeometrySolidBody.test.ts) checks segment zero, the destination face and the remapped coordinate through the atlas at two scales. A crossing below the supported strip must reject and preserve earlier findings. The supplied owner exercises dispatch. A round trip through the built-in split and band producers at a wrapped seam is still unverified here.

- satisfied: false

# src/geometry/solid/IAutoMovieSolidCycle.ts#IAutoMovieSolidCycle.IExact.foot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The parent projector](../../../src/internal/solid-construction/readSplitParentCycle.ts) uses the stored phase sequence and the supplied cut. [Atlas selection](../../../src/internal/solid-body/solidBodyMergeAtlas.ts) consults this projection only when the owner covers the entire unedited chart and its retained-side test has failed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The parent projection keeps the native phase, subtracts an integral number of full turns relative to the first chart vertex and locates the containing interval, including the closing segment. The phase ratio is clamped to [0, 1] and the distance is absolute station displacement in chart units. A rejected cut has no foot. The [fallback for a missing projector](../../../src/internal/solid-cycle/solidCycleFoot.ts) instead ranks Euclidean chart distances. The range in which these rankings are comparable across different boundary owners has not been established.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[Atlas projection](../../../src/geometry/solid/AutoMovieGeometrySolidBody.test.ts) checks the caller's share and the warning from the projection at sizes 0.25 and 8. [The square-cycle test](../../../src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts) covers segment projection and an empty chart with infinite distance. A chord check cannot certify the built-in periodic projector. Its closing interval and a rejected cut still need independent expected results.

- satisfied: false

# src/geometry/solid/IAutoMovieSolidCycle.ts#IAutoMovieSolidCycle.IExact.kept

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The retained-side operator](../../../src/internal/solid-cycle/solidCycleHeld.ts) uses an intact owner's count or an edited segment's side sign and endpoint coordinates. [The split owner](../../../src/internal/solid-construction/readSplitParentCycle.ts) compares the query station against the cut with the declared outward sign.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The intact split keeps the closed half-line where the outward signed station difference is nonpositive. An edited cycle first obtains chord parity, then compares the signed two-dimensional determinant at the closest segment with that owner's decision. A side disagreement flips parity. A failed owner read propagates. The closest-segment correction still lacks a validity bound when separate edited arcs project near the same foot.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[Square hole tests](../../../src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts) compare a complete cycle, its edited copy and a reversed segment at scales 0.1, 1 and 10. [An intact triangle](../../../src/geometry/solid/AutoMovieGeometrySolidBody.test.ts) also tests the retained edge after capture. An edited non-linear arc where the chord and its owner give opposite signs still needs a public control.

- satisfied: false
