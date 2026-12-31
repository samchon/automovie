# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.fractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [package](../../src/index.ts#L6) and [material](../../src/material/index.ts) barrels expose the [fractal builder](../../src/material/AutoMovieGeometryProceduralPattern.ts). [createProceduralFractal](../../src/internal/procedural-material/createProceduralFractal.ts) supplies a plain field for isotropic blotches or directed grain. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) read the same declaration. The [public stretch and centring case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L52) has not run since the evaluator last changed and awaits an independent review.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#fractal produces bounded deterministic patterns across isotropic, stretched axes and scales` checks exact centring at the origin and equates stretch 8 with multiplying both transverse coordinates by eight. Reversing the ratio or scaling the along component violates that relation.

Octave settings and an optional axis with a ratio give the nodes of a centred field. Geometry owns the construction, because the directions come from its frame and the streams must be those its sampler reads. It draws nothing and names no material. Without a stretch the same builder gives features of equal length in every direction. With one it gives streaks along any nonzero axis at any positive ratio. [IAutoMovieProceduralPattern](../../../interface/src/material/IAutoMovieProceduralPattern.ts) refers authors to these builders and admits any other tree beside them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [patternNoise](../../src/internal/procedural-material/patternNoise.ts) emits one noise node and three place coordinates. [centredNoise](../../src/internal/procedural-material/centredNoise.ts) adds two constants, one product and one sum. Isotropic fields skip the frame. No shape builds, mass aggregations or actual field samples occur.
- Shape construction: The directions are coefficients of dot products in feature space. No geometry is tessellated, joined or trimmed.
- Spatial queries: The builder specifies the position of a noise read. Only the sampler looks up lattice gradients. No witness or spatial index is needed.
- Coupling: [patternSpace](../../src/internal/procedural-material/patternSpace.ts) gives the identity place. A stretch uses [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts) and [patternCoordinate](../../src/internal/procedural-material/patternCoordinate.ts) to scale only the two transverse directions. [patternNoise](../../src/internal/procedural-material/patternNoise.ts) copies the layer, count, gain and lacunarity directly. The result is 0.5 + 0.5 times the noise. All coefficients are stated.
- Numerical decisions: The frame switches from Z to X strictly below a sine of 1e-6. A unit stretch still rotates the lattice, so dropping it would change the field. No exact sign predicate contributes.
- Approximation: Use the requested coefficients directly. Compare the rotated coordinates against an independent frame and the scalar against a centred noise sum. No polynomial fit or texture substitution occurs.

For P probes the directed declaration needs one basis against P per-probe constructions. The identity place uses three direct vector records, avoiding three temporary axis tuples and nine scale multiplications. The public case equates stretch 8 to rescaled transverse coordinates.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#a stretched fractal is centred noise in its own basis, formed once for all probes` compares the field, as built and after serialization, with 0.5 + 0.5 times a separate octave sum at coordinates in a basis worked out by hand, for an oblique axis and one at a sine of 1e-9 to Z. A ratio on the axis, a swapped transverse direction or a lost octave setting changes it. The case allows three roots for the basis of 4 and 8 probes, which one declaration a probe exceeds. The answer claims no agreement with the drawn shader.

The source settles this answer. The cases have not run since the evaluator last changed, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each declaration copies numeric directions and octave settings. Probes reuse these coefficients without retaining the input axis or a global table. Axis and ratio edits require new directions. Seed and scale belong to the reader, so their edits leave the declaration valid. The builder retains nothing and returns new records, so an undo declares the field afresh.

The source settles this answer. No case compares an undo on both sampling paths, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.joints

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public declaration](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralJoints](../../src/internal/procedural-material/createProceduralJoints.ts). Geometry assembles a scalar gap and optional centred field for [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts#L48). The [share cases](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L96) and [uncrowded midpoints](../../src/material/AutoMovieGeometryMaterial.test.ts#L169) have not run since the evaluator last changed and await an independent review.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#joints mixes cell differences and fractal noise across shares and scales` compares share one with the next noise stream. `src/material/AutoMovieGeometryMaterial.test.ts#stone has a point in each cube and a joint half way between two of them` bounds the cellular contribution at a joint. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects retaining unreachable noise or cell branches by counting node types.

A stream, octave settings and a share give the nodes of a field that is zero where two cells meet. Geometry owns the relation between the two distances, whose ranks its sampler finds. The joints are values of a scalar field and no cut in a mesh, and drawing them stays with Render. The share runs from cells alone to noise alone, and each end leaves out the other branch. The clamp to one follows from the range of the field, not from a kind of stone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Share zero omits the noise and all octave reads. Share one omits the two rank nodes and their clamp. Interior shares use both terms at one place. This requests no shape, mass or joint geometry.
- Shape construction: The two distance nodes and the minimum and maximum encode scalar saturation. They construct no faces or cut lines.
- Spatial queries: [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) delegates to [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts), which visits at most 27 boxes with rounded face bounds and strict excess pruning. Coincident distances occupy both ranks. The gap reads the second rank first, whose one search supplies F1 and F2. [proceduralPatternGlsl](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts#L48) keys the shared vec2 by layer and generated place expression, then reads its x and y components. Previously the nearest field distinguished two calls at one site. This answer covers the declaration and its binary64 reading, not the drawn shader.
- Coupling: [patternSpace](../../src/internal/procedural-material/patternSpace.ts) builds one identity place for both ranks and [patternNoise](../../src/internal/procedural-material/patternNoise.ts). Clamp F2 − F1 to [0,1] before multiplying by the complement of the share. [centredNoise](../../src/internal/procedural-material/centredNoise.ts) supplies the remaining share on the next stream. No residual unknown remains.
- Numerical decisions: Exact endpoint comparisons preserve every nonzero share. The successor of layer 4294967295 must wrap to zero under unsigned word arithmetic. Unwrapped addition previously emitted an inadmissible stream. No sign predicate is needed.
- Approximation: Neither the gap nor the mixture is fitted. Compare midpoint ties and interior values to the first two independently sorted distances and a separate octave sum.

An interior mixture creates three coordinate nodes against nine for three independent places and six when only the ranks share. One CPU sample needs three dot products against six in the previous mixed tree and one search against two independent rank searches. With share one it needs zero searches. The [omission control](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L242) counts branches.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#joints mix the held gap of two sorted distances with noise of the next stream, wrapped to a word` computes the gap from 27 sorted distances and the noise from a separate octave sum, for shares 0, 0.25 and 1 and for layers 12 and 4294967295. A swapped rank, a wrong share or an unwrapped successor changes the value. `src/material/AutoMovieGeometryProceduralPattern.test.ts#a mixed joint projects its place once for both ranks and the noise` allows three projections for each of 2 and 4 probes, which a copy with a place for each reader exceeds. `src/internal/procedural-material/evaluateProceduralPattern.test.ts#both cell ranks are right in either order, and a second rank supplies the first` bounds the search of the two ranks.

The source settles this answer. The cases have not run since the evaluator last changed, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned declaration shares the same place across all demanded branches. A scalar evaluation stores values by reference, and also shares cell pairs at equal evaluated sites after serialization breaks identity. No rank or draw history persists. The builder retains nothing, so an edit of the layer, share or octaves and its undo declare the field afresh. At share zero the octave settings are not in the declaration at all.

The source settles this answer. No case compares an undo, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.rings

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [rings builder](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralRings](../../src/internal/procedural-material/createProceduralRings.ts) for a scalar about a line through the origin with an arbitrary nonzero axis. Both [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) read the returned nodes. The [axis and spacing case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L135) has not run on the present source.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#rings builds coaxial periodic rings along any nonzero axis and scale` checks the axis, crest and next valley. `src/material/AutoMovieGeometryMaterial.test.ts#wood of 0.01 m has 100 rings along a metre from its axis` counts 100 crests per metre for the stated scale. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects a noise branch at zero amplitude. `packages/render/src/internal/surface-shaders/proceduralPatternGlsl.test.ts#gives one source to patterns that differ in their numbers only` checks that changing amplitude between 0.3 and 0.1 preserves generated shader source.

An axis, an amplitude, a wander and octave settings give the nodes of a periodic profile over the distance to a line. That distance and its phase are geometry of the sampling space, so Geometry owns the construction and Render draws it. Any nonzero axis, any amplitude from zero up and any positive wander are admitted. An amplitude of zero gives rings without displacement and leaves the noise out. Every number that shapes the rings comes from the declaration, so the field is not limited to wood.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With zero amplitude build no noise, wander coordinates or octave settings. A displaced ring needs one such noise node. No shape or mass work is involved.
- Shape construction: [patternCoordinate](../../src/internal/procedural-material/patternCoordinate.ts) projects onto two transverse directions of [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts). Their length gives the radius without building a tube or trimming any faces.
- Spatial queries: Distance to the line follows directly from its transverse components. There is no closest-point index or candidate rejection.
- Coupling: [patternFraction](../../src/internal/procedural-material/patternFraction.ts) removes whole turns from the radius. Add amplitude times the noise at the point divided by wander, reducing the displacement separately if amplitude exceeds one. Squaring the sine of π times that phase gives the profile. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) reads the shared wave once and uses one two-component norm. No solve applies.
- Numerical decisions: At radius 2^53 the previous expression lost the π/2 shift after multiplying by 2π. Removing integral turns before adding the displacement retains the fractional phase. If 1 / wander overflows, use the representable factors 2^-512 / wander and 2^512. Only zero amplitude suppresses the noise. No exact predicate selects a crest.
- Approximation: The independent profile at radius r and displacement d is (1 − cos(2π(r + d))) / 2. Whole-turn removal and the squared sine are identities. No fitted wave changes the period. Only the undisplaced field is invariant under axial translation.

For P probes a declaration prepares one basis and one ordinary reciprocal for nonzero amplitude against P repetitions. The exceptional reciprocal needs an extra division at construction and three scalar multiplications per probe. Zero amplitude saves P field reads. Reducing the radius adds a floor and subtraction but bounds the sine argument independently of radius. The [100-ring case](../../src/material/AutoMovieGeometryMaterial.test.ts#L142) and [omitted branch](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L242) check the spacing and the skipped noise.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#rings are the raised cosine of radius and wander` compares two axes and the amplitudes 0, 0.35 and 2.5 with that profile, whose radius and noise come from a basis by hand and a separate octave sum. It requires exact valleys at the radii 2^40, 2^52 − 1, 2^53 and 2^80, an exact crest at 2^52 − 0.5, and the displaced profile for a wavelength of 2^-1073. A phase that keeps its whole turns, a displacement of the wrong period or an infinite reciprocal fails it. `src/material/AutoMovieGeometryProceduralPattern.test.ts#rings take one length and one sine a probe, and no noise without amplitude` allows one root and one sine for each of 2 and 4 probes. A basis for each probe exceeds the first bound and a copy with two waves the second.

The source settles this answer. The cases have not run since the evaluator last changed, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One declaration stores directions and octave coefficients. The shared wave in its square uses one node identity. After serialization the evaluator still shares the same numeric angle and octave read within the point. The builder retains nothing, so an edit of the axis or amplitude and its undo declare the field afresh. At zero amplitude, wander and octaves are not in the declaration, so their edits change nothing. Render keeps one shader source for declarations that differ in numbers only, as its [source control](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.test.ts#L19) checks.

The source settles this answer. No case compares an undo, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.weave

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public weave](../../src/material/AutoMovieGeometryProceduralPattern.ts) delegates to [createProceduralWeave](../../src/internal/procedural-material/createProceduralWeave.ts). [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) and [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) consume two orthogonal thread systems. The [crossing and jitter case](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L190) on unrelated axes and scales has not run on the present source.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#weave alternates warp and weft threads across arbitrary axes, jitter and scales` checks thread centres and corners across frames and scales. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` checks both parity classes under jitter. `src/material/AutoMovieGeometryProceduralPattern.test.ts#omits zero-weight noise, cell, and random branches from generated pattern trees` detects random nodes at zero jitter.

An axis, a jitter and a stream give the nodes of two crossing thread systems that take turns on top. Geometry owns this construction from projections, parity and phase. It is a field of a surface and not a garment: yarn, panels and mass have other operations. The builder supplies the plain weave for any nonzero axis, jitter within [0, 1] and stream. Another binding is another tree of the same nodes and needs no change here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The two systems share projections, profiles and crossing parity. Their maximum supplies one field. Zero jitter emits no random nodes. No yarn geometry, mass or support load is required.
- Shape construction: The squared sine of a fractional coordinate defines a thread profile. There are no thread faces, joins or intersections. [patternFraction](../../src/internal/procedural-material/patternFraction.ts) shares the floor with the parity and jitter expressions.
- Spatial queries: The integer thread index selects a random word directly. The two systems use consecutive layer words. No hierarchy, nearest-feature test or witness is involved.
- Coupling: For position i + f with integer i and 0 ≤ f < 1, sin(π(i + f)) equals the sign (−1)^i times sin(πf). Each system uses the other profile as its run sine and the product of both parity signs. Opposite signs on this term alternate the top thread. The same profile node supplies both factors of its square.
- Numerical decisions: Compute the remainder i − 2 floor(i / 2) before subtracting twice that remainder from one. This works for negative indices and preserves the one at large indices. Directly forming π times an integral run near 2^53 previously lost its zero. Reducing first keeps the angle within one half-turn. Wrap the weft layer to a word. Exact orientation predicates are unnecessary.
- Approximation: The profile and run transformation follow the sine identity. No fitted wave or interpolated random value replaces them.

At an interior point with both systems active, the constructed graph has at most two distinct sine evaluations against four with separate profile and run expressions. It adds one shared parity product. A vanishing profile can omit the coverage and jitter factors. The [zero-jitter control](../../src/material/AutoMovieGeometryProceduralPattern.test.ts#L242) counts random nodes, while the [statistics case](../../src/material/AutoMovieGeometryMaterial.test.ts#L344) checks alternating crossings. The first passes on the present source, and the second has not run since the evaluator last changed. The answer claims no agreement with the drawn shader.

`src/material/AutoMovieGeometryProceduralPattern.test.ts#weave is two trains of squared sines, raised by turns at either sign of a thread` compares two axes, two jitters and a layer that wraps with a formula that reduces no phase and shifts the sine along each thread by its index, on both signs of the thread numbers. `src/material/AutoMovieGeometryProceduralPattern.test.ts#weave keeps its profiles, its parity and its streams at thread numbers without a spare bit` reads seams at 2^53, where the values are exactly one half and zero, and centres of crossings near 2^51, where full jitter gives the draw of the thread on top. An angle formed before the reduction or a parity that loses its last bit changes them. `src/material/AutoMovieGeometryProceduralPattern.test.ts#weave takes two sines a probe` allows two for each of 2 and 4 probes, which a copy with six profiles exceeds.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One normalized axis and [one transverse cross](../../src/internal/procedural-material/proceduralAcross.ts) supply both projections, omitting the unread normal. Each index serves its own profile, the shared crossing sign and optional jitter. Point-local values stay off the declaration. A layer edit cannot affect a zero-jitter field. The [CPU evaluator](../../src/internal/procedural-material/evaluateProceduralPattern.ts) shares equal angles even when serialized copies lose identity. The builder retains nothing, so an edit of the axis, layer or jitter and its undo declare the field afresh.

The source settles this answer. No case compares an undo, and independent review and CI are still due.

- satisfied: true
