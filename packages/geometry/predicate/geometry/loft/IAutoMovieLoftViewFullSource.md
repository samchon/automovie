# src/geometry/loft/IAutoMovieLoftViewFullSource.ts#IAutoMovieLoftViewFullSource.IReader.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [station jet](../../../src/internal/solid-construction/prepareOriginalViewJet.ts) uses the prepared scalar curves, the axis's own derivative callback and the station. The world jet also depends on polar phase and the declaration's relief fields. The axis is the callback receiver. No name selects a derivative law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[World preparation](../../../src/internal/solid-construction/prepareOriginalViewJet.ts) snapshots the origin and both basis vectors through second order. Differentiating O + xU + yV in physical station and phase gives six rows. The [native jet](../../../src/internal/loft/engineLoftSectionNative/jet.ts) reads the radial derivatives from the conic section or the split chain. A regular derivative does not exist at a collapsed pole. An absent axis jet, unavailable frame or invalid phase gives a finding. The split chain's near-linear and endpoint tests still need range and conditioning evidence at the ray solver.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [held ring test](../../../src/geometry/loft/AutoMovieGeometryLoftViewFullSource.test.ts) checks position and all five partials against a polynomial-radius circle under a drifting level plane and a permuted straight frame, with scales 0.5 and 4. The same points remain readable when the axis supplies no derivatives, and jet reports the missing axis. The test checks stations below and above the domain. It leaves NaN stations unverified. Cover split, relieved and collapsed sources through this same public reader before extending the derivative claim to those branches.

- satisfied: false

# src/geometry/loft/IAutoMovieLoftViewFullSource.ts#IAutoMovieLoftViewFullSource.IReader.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [point reader](../../../src/internal/loft/engineLoftViewFullSource/create.ts) selects a section by station in millimetres and evaluates it by phase in radians. The direct outlines, frame and relief data belong to that source. Declaring a different owner name cannot affect the section.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The reader applies the frame's affine map to the local polar intersection, then adds the declared relief. An admitted tip uses its origin. Regular sections need a positive radial norm. [The packed split-ray solver](../../../src/internal/conic/engineViewChain/solveCompiledArcRay.ts) tests a rational quadratic, switches to a linear equation at a relative coefficient share of 1e−15 and admits parameters 1e−12 outside either endpoint before snapping them back. Both shares are dimensionless. No positive forward intersection produces a surface finding. Establish those two guards from the input and arithmetic error before certifying the full method.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[World point checks](../../../src/geometry/loft/AutoMovieGeometryLoftViewFullSource.test.ts) vary station order, scale, frame and positive and negative phases against independent coordinates. They also distinguish signed zero in axis inputs, keep new readers isolated and require an exterior station to report its domain. The comparison to pointAt checks the held reader at the last section. Add an independent noncircular split section and a collapsed tip to exercise both polar branches.

- satisfied: false

# src/geometry/loft/IAutoMovieLoftViewFullSource.ts#IAutoMovieLoftViewFullSource.IReader.pointAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[Section preparation](../../../src/internal/loft/engineLoftViewFullSource/create.ts) takes one station, its four signed outlines, fullness, cap records, frame and reliefs. It copies the axis origin and axes, so a later frame callback can reuse its own storage without changing a held section.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The station is admitted against the inclusive original millimetre interval. Four zero extents are required at a pole. Else [point preparation](../../../src/internal/loft/engineLoftSectionNative/point.ts) compiles the rational arcs and returns a phase function. Direct frame placement needs no axis derivatives. A malformed tip or missing primal section has no reader. Successful samples use fresh triples. The returned function shares the split-root thresholds described under point, so the solver's error analysis is still required.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

At scales 0.5 and 4, [the held ring](../../../src/geometry/loft/AutoMovieGeometryLoftViewFullSource.test.ts) remains readable after visiting other stations and agrees with a separately evaluated world circle through both frame choices. The test checks findings for finite stations outside the domain. Nonfinite inputs remain unverified. [The station-count test](../../../src/internal/loft/engineLoftViewFullSource/create.test.ts) exercises 10 and 200 phases and mutated axis scratch. A direct public test of a held pole and a split, noncircular section remains necessary.

- satisfied: false
