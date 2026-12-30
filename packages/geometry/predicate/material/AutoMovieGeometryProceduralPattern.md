# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.fractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [package](../../src/index.ts#L6) and [material](../../src/material/index.ts) barrels expose the [fractal builder](../../src/material/AutoMovieGeometryProceduralPattern.ts). [createProceduralFractal](../../src/internal/procedural-material/createProceduralFractal.ts) supplies a plain field for isotropic blotches or directed grain. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) read the same declaration. The [public stretch and centring case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L49) has no current result.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#fractal produces bounded deterministic patterns across isotropic, stretched axes and scales` checks exact centring at the origin and equates stretch 8 with multiplying both transverse coordinates by eight. Reversing the ratio or scaling the along component violates that relation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [patternNoise](../../src/internal/procedural-material/patternNoise.ts) emits one noise node and three place coordinates. [centredNoise](../../src/internal/procedural-material/centredNoise.ts) adds two constants, one product and one sum. Isotropic fields skip the frame. No shape builds, mass aggregations or actual field samples occur.
- Shape construction: The directions are coefficients of dot products in feature space. No geometry is tessellated, joined or trimmed.
- Spatial queries: The builder specifies the position of a noise read. Only the sampler looks up lattice gradients. No witness or spatial index is needed.
- Coupling: [patternSpace](../../src/internal/procedural-material/patternSpace.ts) gives the identity place. A stretch uses [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts) and [patternCoordinate](../../src/internal/procedural-material/patternCoordinate.ts) to scale only the two transverse directions. [patternNoise](../../src/internal/procedural-material/patternNoise.ts) copies the layer, count, gain and lacunarity directly. The result is 0.5 + 0.5 times the noise. All coefficients are stated.
- Numerical decisions: The frame switches from Z to X strictly below a sine of 1e-6. A unit stretch still rotates the lattice, so dropping it would change the field. No exact sign predicate contributes.
- Approximation: Use the requested coefficients directly. Compare the rotated coordinates against an independent frame and the scalar against a centred noise sum. No polynomial fit or texture substitution occurs.

For P probes the directed declaration needs one basis against P per-probe constructions. The identity place uses three direct vector records, avoiding three temporary axis tuples and nine scale multiplications. Compare a lattice origin, a diagonal and a near-polar axis across scales against an independent basis and weighted noise reference. The public case equates stretch 8 to rescaled transverse coordinates. The earlier check does not establish current consumer parity or work.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each declaration copies numeric directions and octave settings. Probes reuse these coefficients without retaining the input axis or a global table. Axis and ratio edits require new directions. Seed and scale belong to the reader. Compare edits and undo against fresh declarations on both sampling paths. Geometry has no same-revision result for those controls.

- satisfied: false

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.joints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public declaration](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralJoints](../../src/internal/procedural-material/createProceduralJoints.ts). Geometry assembles a scalar gap and optional centred field for [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts#L48). The [share cases](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L93) and [uncrowded midpoints](../../src/material/AutoMovieGeometryMaterial.test.ts#L167) have no current pass.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#joints mixes cell differences and fractal noise across shares and scales` compares share one with the next noise stream. `src/material/AutoMovieGeometryMaterial.test.ts#stone has a point in each cube and a joint half way between two of them` bounds the cellular contribution at a joint. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects retaining unreachable noise or cell branches by counting node types.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Share zero omits the noise and all octave reads. Share one omits the two rank nodes and their clamp. Interior shares use both terms at one place. This requests no shape, mass or joint geometry.
- Shape construction: The two distance nodes and the minimum and maximum encode scalar saturation. They construct no faces or cut lines.
- Spatial queries: [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) delegates to [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts), which visits at most 27 boxes with rounded face bounds and strict excess pruning. Coincident distances occupy both ranks. One point-local lookup supplies F1 and F2. [proceduralPatternGlsl](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts#L48) keys the shared vec2 by layer and generated place expression, then reads its x and y components. Previously the nearest field distinguished two calls at one site. A generated-source count and shader results are still missing.
- Coupling: [patternSpace](../../src/internal/procedural-material/patternSpace.ts) builds one identity place for both ranks and [patternNoise](../../src/internal/procedural-material/patternNoise.ts). Clamp F2 − F1 to [0,1] before multiplying by the complement of the share. [centredNoise](../../src/internal/procedural-material/centredNoise.ts) supplies the remaining share on the next stream. No residual unknown remains.
- Numerical decisions: Exact endpoint comparisons preserve every nonzero share. The successor of layer 4294967295 must wrap to zero under unsigned word arithmetic. Unwrapped addition previously emitted an inadmissible stream. No sign predicate is needed.
- Approximation: Neither the gap nor the mixture is fitted. Compare midpoint ties and interior values to the first two independently sorted distances and a separate octave sum.

An interior mixture creates three coordinate nodes against nine for three independent places and six when only the ranks share. One CPU sample needs three dot products against six in the previous mixed tree and one search against two independent rank searches. With share one it needs zero searches. The [omission control](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L239) counts branches. It does not establish projection counts, maximum-layer wrap or independent gap accuracy. The earlier check predates these changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned declaration shares the same place across all demanded branches. A scalar evaluation stores values by reference, and also shares cell pairs at equal evaluated sites after serialization breaks identity. No rank or draw history persists. Layer, share and octave edits and undo need fresh scalar comparisons, including a share-zero edit of unused noise inputs. No current public counts exist.

- satisfied: false

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.rings

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [rings builder](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralRings](../../src/internal/procedural-material/createProceduralRings.ts) for a scalar about a line through the origin with an arbitrary nonzero axis. Both [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) read the returned nodes. The [axis and spacing case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L132) has no same-revision result.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#rings builds coaxial periodic rings along any nonzero axis and scale` checks the axis, crest and next valley. `src/material/AutoMovieGeometryMaterial.test.ts#wood of 0.01 m has 100 rings along a metre from its axis` counts 100 crests per metre for the stated scale. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects a noise branch at zero amplitude. `packages/render/src/internal/surface-shaders/proceduralPatternGlsl.test.ts#gives one source to patterns that differ in their numbers only` checks that changing amplitude between 0.3 and 0.1 preserves generated shader source.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With zero amplitude build no noise, wander coordinates or octave settings. A displaced ring needs one such noise node. No shape or mass work is involved.
- Shape construction: [patternCoordinate](../../src/internal/procedural-material/patternCoordinate.ts) projects onto two transverse directions of [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts). Their length gives the radius without building a tube or trimming any faces.
- Spatial queries: Distance to the line follows directly from its transverse components. There is no closest-point index or candidate rejection.
- Coupling: [patternFraction](../../src/internal/procedural-material/patternFraction.ts) removes whole turns from the radius. Add amplitude times the noise at the point divided by wander, reducing the displacement separately if amplitude exceeds one. Squaring the sine of π times that phase gives the profile. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) reads the shared wave once and uses one two-component norm. No solve applies.
- Numerical decisions: At radius 2^53 the previous expression lost the π/2 shift after multiplying by 2π. Removing integral turns before adding the displacement retains the fractional phase. If 1 / wander overflows, use the representable factors 2^-512 / wander and 2^512. Only zero amplitude suppresses the noise. No exact predicate selects a crest.
- Approximation: The independent profile at radius r and displacement d is (1 − cos(2π(r + d))) / 2. Whole-turn removal and the squared sine are identities. No fitted wave changes the period. Only the undisplaced field is invariant under axial translation. Rounding still needs comparison near integral and half-integral phases.

For P probes a declaration prepares one basis and one ordinary reciprocal for nonzero amplitude against P repetitions. The exceptional reciprocal needs an extra division at construction and three scalar multiplications per probe. Zero amplitude saves P field reads. Reducing the radius adds a floor and subtraction but bounds the sine argument independently of radius. The [100-ring case](../../src/material/AutoMovieGeometryMaterial.test.ts#L140) and [omitted branch](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L239) leave huge integral radii, subnormal wander and direct work counts open.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One declaration stores directions and octave coefficients. The shared wave in its square uses one node identity. After serialization the evaluator still shares the same numeric angle and octave read within the point. Rebuilding after axis and amplitude edits must reflect new phases. At zero amplitude, wander and octave edits have no effect. Compare edits and undo with fresh independent profiles, including the [shader source control](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.test.ts#L19). No same-revision consumer result is available.

- satisfied: false

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.weave

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public weave](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralWeave](../../src/internal/procedural-material/createProceduralWeave.ts). [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) consume two orthogonal thread systems. The [crossing and jitter case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L187) on unrelated axes and scales has no same-revision result.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#weave alternates warp and weft threads across arbitrary axes, jitter and scales` checks thread centres and corners across frames and scales. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` checks both parity classes under jitter. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects random nodes at zero jitter. Public controls for negative indices, large runs and layer wrap remain missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The two systems share projections, profiles and crossing parity. Their maximum supplies one field. Zero jitter emits no random nodes. No yarn geometry, mass or support load is required.
- Shape construction: The squared sine of a fractional coordinate defines a thread profile. There are no thread faces, joins or intersections. [patternFraction](../../src/internal/procedural-material/patternFraction.ts) shares the floor with the parity and jitter expressions.
- Spatial queries: The integer thread index selects a random word directly. The two systems use consecutive layer words. No hierarchy, nearest-feature test or witness is involved.
- Coupling: For position i + f with integer i and 0 ≤ f < 1, sin(π(i + f)) equals the sign (−1)^i times sin(πf). Each system uses the other profile as its run sine and the product of both parity signs. Opposite signs on this term alternate the top thread. The same profile node supplies both factors of its square.
- Numerical decisions: Compute the remainder i − 2 floor(i / 2) before subtracting twice that remainder from one. This works for negative indices and preserves the one at large indices. Directly forming π times an integral run near 2^53 previously lost its zero. Reducing first keeps the angle within one half-turn. Wrap the weft layer to a word. Exact orientation predicates are unnecessary.
- Approximation: The profile and run transformation follow the sine identity. No fitted wave or interpolated random value replaces them. Compare negative and large indices, both parity classes and zero versus positive jitter against independently reduced phases.

At an interior point with both systems active, the constructed graph has at most two distinct sine evaluations against four with separate profile and run expressions. It adds one shared parity product. A vanishing profile can omit the coverage and jitter factors. The [zero-jitter control](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L239) counts random nodes, while the [statistics case](../../src/material/AutoMovieGeometryMaterial.test.ts#L342) checks alternating crossings. Neither measures sine counts or full shader agreement. Results remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One normalized axis and [one transverse cross](../../src/internal/procedural-material/proceduralAcross.ts) supply both projections, omitting the unread normal. Each index serves its own profile, the shared crossing sign and optional jitter. Point-local values stay off the declaration. A layer edit cannot affect a zero-jitter field. Compare axis, layer and jitter edits and undo against fresh values. The [CPU evaluator](../../src/internal/procedural-material/evaluateProceduralPattern.ts) shares equal angles even when serialized copies lose identity. Check that both the original and the restored declaration need at most two sine calls. The earlier check predates this evaluator.

- satisfied: false
