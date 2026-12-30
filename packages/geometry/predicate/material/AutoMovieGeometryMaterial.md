# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [package](../../src/index.ts#L6) and [material](../../src/material/index.ts) barrels expose the [word permutation](../../src/material/AutoMovieGeometryMaterial.ts#L30) through [pcg3d](../../src/internal/procedural-material/pcg3d.ts). Geometry uses it for both [proceduralKey](../../src/internal/procedural-material/proceduralKey.ts) and [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts). Neither consumer requires a generator with mutable state or an ordered sequence of draws. The [four reference triples](../../src/material/AutoMovieGeometryMaterial.test.ts#L26) check all channels, including the equivalent words −1 and 4294967295. No run covers this revision.

`src/material/AutoMovieGeometryMaterial.test.ts#PCG3D turns %j into the words of its definition` compares all three channels for (0,0,0), (3,5,7), (4294967295,0,2) and (−1,0,2). Reordering dependent channel updates or losing unsigned reduction changes the supplied words. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` compares two fresh calls at (1,2,3), but does not mutate the first tuple.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The public tuple needs all three words. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) also serves consumers that need only the first word, without building a result tuple for them. Neither path requests shapes or mass.
- Shape construction: No vertices, faces or joins participate in integer mixing.
- Spatial queries: The inputs already identify the lattice coordinate. There is no search or witness.
- Coupling: Three independent affine updates precede two ordered mixing rounds separated by a half-word XOR. Each round feeds the new first word to the second and both to the third. The first output has no dependency on the last two updates.
- Numerical decisions: `Math.imul` keeps the low 32 bits. Adding a signed product to an unsigned word stays below 2^33 in magnitude, so the sum is exact before unsigned reduction. No geometric signs are tested.
- Approximation: This is the integer law itself. Truncating the last round after its first word leaves that word unchanged.

For one complete result the bound is nine `imul` calls. A first-word reader needs seven against nine in a full permutation. Compare the three channels to independent modulo arithmetic, including negative coordinates and word wrap. The earlier run predates the shared implementation. There is no current count or pass.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[pcg3d](../../src/internal/procedural-material/pcg3d.ts) supplies a fresh tuple to [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts). A single keyed lookup can overwrite that tuple after copying the key words. A [batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) keeps read-only stream words separate from feature scratch. Mutating a public result must leave the [replay](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) unchanged. Geometry still needs that mutation control and independent replay after a coordinate edit and undo.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public cell reader](../../src/material/AutoMovieGeometryMaterial.ts#L47) and [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) call [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) with a seed, layer and three lattice coordinates. Geometry returns only the first two distances in the [declared neighbourhood](../../../interface/src/material/IAutoMovieProceduralPattern.ts#L106). Coincident rounded origins still represent distinct entries. The [feature and midpoint case](../../src/material/AutoMovieGeometryMaterial.test.ts#L167) and [unpruned scan](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) have no result on this revision.

`src/material/AutoMovieGeometryMaterial.test.ts#stone has a point in each cube and a joint half way between two of them` checks zero distance at known features and equal ranks at uncrowded midpoints. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` detects a false box rejection by comparing both distances and counts total integer multiplications. Missing public controls must isolate each root rank, the tiny scaled distance and the equality cutoff against a full independent scan.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Maintain two squared ranks without sorting or retaining a list of features. No shape or mass work occurs. A second zero square ends traversal because no smaller square can occur and all features with vanishing squares coincide.
- Shape construction: A feature is its rounded lattice origin plus three unsigned fractions in [0,1). Enclosing each rounded sum between its origin and the rounded origin plus one includes points rounded onto the upper face.
- Spatial queries: [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) visits the centre, faces, edges and corners. The centre interval has gap zero. On the negative side use max(0, x − ((floor(x) − 1) + 1)) and on the positive side max(0, floor(x) + 1 − x), with the same rounding as feature placement. Monotonicity of rounding, squaring nonnegative gaps and ordered addition bounds the computed feature square from below. For a pair or F2, skip only strict excess over the second square. A standalone F1 uses the first square instead. An equal minimum fills the second rank. There are no witness IDs to order.
- Coupling: The six face gaps serve all boxes. Each surviving feature uses one permutation and updates both ranks. Previously the scan took a norm for every survivor and reconstructed a cutoff from its successor. Ranking the radicands removes those repeated operations.
- Numerical decisions: Every rounded feature coordinate is a multiple of 2^-32. Two distinct features cannot both be within a few multiples of 2^-450 of one point. At squared distance at most 3 × 2^-900 retain one [scaled norm](../../src/internal/binary64/binary64Operations/hypotBinary64.ts) for all such coincident candidates, including underflowed squares. Above that bound at least one component exceeds 2^-450 and the local offsets cannot reach the large scaling branch. The ordinary norm uses exactly the ranked sum before its monotone square root. Exact predicate count is zero.
- Approximation: No distance fit or enlarged search replaces the 27 hashed points. The one-unit guarantee outside the neighbourhood relies on distinct unit lattice origins. At collapsed binary64 origins the comparison is with the declared rounded scan.

For H surviving features, at most 27 box visits and H feature tests need six face squares and 9(1+H) integer products on a scalar call. A full scan using one shared key costs 252 integer products and 27 norms. At most two distinct returned ranks need roots, versus H before deferral. A batch with an existing key pays 9H products. The root of a single cells expression bypasses the site map and requests one distance. A first-rank hit at the central feature stops after one candidate while a full pair needs at least two. The second-rank path omits the first root unless the tiny norm needs scaling. The [public sweep](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) compares 64 points and signed powers 52, 53, 54 and 60 to a scan using the public hash and host norm within 1e-14. It cannot prove bitwise identity or count roots. Geometry still needs independent feature generation, rounded ties, underflow and work counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [public pair](../../src/internal/procedural-material/proceduralCells.ts) supplies a fresh two-slot output to the shared rank reader. A scalar call copies the key words before reusing its tuple. A batch gives each scan separate writable scratch. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) shares the rank pair when layer and position match within one point. There is no index to refit. Interleaved rank reads, layer and position edits and undo need fresh scans. The earlier selected run cannot establish current counts.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public octave reader](../../src/material/AutoMovieGeometryMaterial.ts#L65), [wearWeight](../../src/internal/procedural-material/wearWeight.ts) and [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) use [proceduralFractal](../../src/internal/procedural-material/proceduralFractal.ts) for normalized noise. The [declaration](../../../interface/src/material/IAutoMovieProceduralPattern.ts#L60) gives octave k stream layer + k. Skipping an octave never advances any other stream. The [empty sum and octave edit](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) remain unverified.

`src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` checks zero for the empty extension and a changed result after reducing the octave count to two, followed by exact replay. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` detects a nonzero lattice value or a range violation. Missing controls must compare growing gain, extreme lacunarity, mixed overflow and unsigned layer wrap against a separately normalized sum.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The origin stays on the lattice at every frequency. Integer coordinates and integer lacunarity also give zero for every octave. Both return before any gradient work. Otherwise zero-weight tails stop and silent octaves with positive weights still contribute to normalization. Shape and mass counts are zero.
- Shape construction: Octaves change sampling frequency without creating any surface representation.
- Spatial queries: Neighbour selection belongs to [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts). No distance ranking or hierarchy is needed.
- Coupling: The frequency follows lacunarity. For gain at most one, multiply the previous amplitude by gain. For gain above one divide both preceding sums by gain before adding a sample with unit weight. This divides the weighted sum and its denominator by the same highest power of gain and keeps each bounded by the octave count.
- Numerical decisions: At octave 1024 with lacunarity 2, frequency can overflow before a small point times frequency does. Move 512 binary exponents from the frequency into the point per shift, at most twice for a product below 2^2048. For shrinking frequency at least 2^-1022 times lacunarity at least 2^-1074, three reverse shifts suffice to restore normal range. This preserves the product while the shifted operands are representable. A decaying weight rounded to zero cannot recover. If doubling a maximum coordinate overflows while another coordinate remains fractional, forming the fractional part directly would subtract infinities. The product has at most 106 significant bits, so an overflow has zero fraction and its integer is divisible by 2^32. The local latticeCoordinate uses zero for that component only. No sign predicate participates.
- Approximation: No octave fit or frequency cutoff is applied. Growing gain uses normalized partial sums to avoid infinity divided by infinity. Geometry still needs a high precision weighted reference for this rounding order, extreme frequencies and the [−1,1] bound. The [shader](../../../render/src/internal/surface-shaders/PROCEDURAL_NOISE_GLSL.ts#L43) now divides both sums by growing gain before each subsequent octave, retaining pixel-footprint attenuation in the numerator and full amplitude in the denominator. Independent shader parity for unfiltered octaves remains unverified.

For N positive requested octaves and A nonlattice reads, a scalar call needs at most 65A integer products and N−1 frequency steps. Each step has at most three additional multiplications to rescale the frequency and three coordinate shifts per rescaling. An eager loop issues N noise calls and N updates even for the integral lattice case, which now takes zero. The [statistics case](../../src/material/AutoMovieGeometryMaterial.test.ts#L342) checks the lattice mean and range. The earlier selected run supplies no current proof.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The recurrence keeps only the current point, frequency, amplitude and sums. A [piece batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) shares each demanded seed and layer word triple across points, never the preceding octave’s sample. The public edit and undo still need fresh controls for the point, seed, layer, octave count, gain and lacunarity, including stream wrap.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public frame](../../src/material/AutoMovieGeometryMaterial.ts#L86), [createProceduralFractal](../../src/internal/procedural-material/createProceduralFractal.ts) and [createProceduralRings](../../src/internal/procedural-material/createProceduralRings.ts) use [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts) for unrelated sampling axes. [Weave](../../src/internal/procedural-material/createProceduralWeave.ts) uses only the axis and [transverse direction](../../src/internal/procedural-material/proceduralAcross.ts). The threshold is the published reference convention. The [orthogonality case](../../src/material/AutoMovieGeometryMaterial.test.ts#L424), [near-pole sweep](../../src/material/AutoMovieGeometryMaterial.test.ts#L635) and [equality control](../../src/material/AutoMovieGeometryMaterial.test.ts#L643) have no current results.

`src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` checks unit lengths and pairwise dot products. `src/material/AutoMovieGeometryMaterial.test.ts#proceduralFrame uses sampling X only below the one microradian cross threshold` detects a reversed transverse sign on both sides of the switch. `src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` requires Z at exact equality. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` would expose lost normalization at scales 1e-200, 1e200 and 1e308.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One axis and two transverse directions are required. No part, geometry build or mass aggregation participates.
- Shape construction: The cross products define orientation only. There is no surface tessellation to simplify or trim.
- Spatial queries: The reference is fixed by a sine comparison, with no nearest-neighbour search.
- Coupling: Normalize the input once and measure the XY length, which equals the length of the cross with Z. Select the reference before forming one transverse cross. Only the X branch needs another norm. The final cross fixes handedness for consumers of the normal.
- Numerical decisions: The scaled tuple normalization in [unit](../../src/internal/vectors/tuple3/unit.ts) protects the input direction. With unit along, the first length is the sine to Z. Strictly below 1e-6 the X cross has length at least sqrt(1−1e-12) in real arithmetic. At equality Z remains selected. No exact orientation predicate is used.
- Approximation: No fitted rotation is applied. Length and dot products alone miss a sign reversal, so compare the ordered vectors including the sign of across and the cross defining normal.

For the Z branch the transverse norm count is one against two when the selected vector is normalized afresh. The fallback takes two norms but only one transverse cross against two previously. Weave saves a further cross and its tuple by omitting the normal. The public sweep across the threshold and axes from `1e-200` through `1e308` needs rerunning with the new norm reuse. No current work count is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each builder stores directions derived from one frame in the nodes. No axis or frame survives as mutable shared state. Axis edits require a new basis. Seed, colour and roughness are unread. Compare a rebuilt basis and restored axis to independent fresh vectors, including both reference branches. No same-revision verification exists.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public hash](../../src/material/AutoMovieGeometryMaterial.ts#L97) delegates to [proceduralHash](../../src/internal/procedural-material/proceduralHash.ts). [proceduralKey](../../src/internal/procedural-material/proceduralKey.ts) separates the seed and stream for lattice, gradient and random reads. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) writes the three channels into the spent key tuple. The [three-seed BigInt control](../../src/material/AutoMovieGeometryMaterial.test.ts#L643) checks negative and maximum words. Its result is pending.

`src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` compares every channel to independent modular products across three seeds. `src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` checks that changing the seed changes the output while replaying the original input reproduces it. Neither measures scratch isolation in a batch.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The public operation returns three words. A random scalar consumes only the first final word. Neither consumer prepares a shape or aggregates mass.
- Shape construction: A lattice address is data, with no face construction or geometric approximation.
- Spatial queries: The caller supplies the integer coordinates directly. No bounds or spatial traversal apply.
- Coupling: Mix seed, salt and `0x9e3779b9` once. XOR each coordinate with its key channel before the second permutation. The salt constant is the floor of 2^32 divided by the golden ratio, a stream convention.
- Numerical decisions: Bitwise XOR and unsigned conversion preserve the low 32 bits of negative coordinates. The mixer reduces each multiply-add to a word. No geometric predicate or root test participates.
- Approximation: Exact modular words are required. No statistical estimate substitutes for channel equality.

The complete hash uses 18 integer products. The random-node path uses 9+7 against 18 for an unused triple. Compare all three words to independent modular arithmetic for negative, maximum and wrapped coordinates and compare random values to the first word divided by 2^32. Public results and counts remain pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A single lookup prepares one key and performs one coordinate permutation. [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts) and [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) hoist the key over their own corners and cells. [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) shares it across probes at a fixed seed, indexing by the unsigned layer word. Changing salt or seed changes the key. Coordinate edits affect only the second input. The [seed replay](../../src/material/AutoMovieGeometryMaterial.test.ts#L424) and independent undo comparisons need same-revision results.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [material reader](../../src/material/AutoMovieGeometryMaterial.ts#L114) delegates to [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts). Fractal fields and wear read this seeded scalar. The [81-corner slope case](../../src/material/AutoMovieGeometryMaterial.test.ts#L36) and [face continuity case](../../src/material/AutoMovieGeometryMaterial.test.ts#L342) have no current run.

`src/material/AutoMovieGeometryMaterial.test.ts#the noise rises from each lattice corner along two of the three axes, as Perlin's twelve gradients do` checks gradient lengths and integer slopes. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` detects a jump across a lattice face. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` would detect computing complete keyed triples at every interior corner through its 65-product bound.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Evaluate only corners that can affect the ordered blend. At an integer coordinate the zero fade selects the near plane. At three integer coordinates the dot product is zero. No shape build or mass calculation contributes.
- Shape construction: Corner gradients are signed coordinate pairs selected by four bits. They define a scalar field without mesh interpolation.
- Spatial queries: Floor selects the cube directly. With D nonintegral coordinates at most 2^D corners contribute. The exact lattice vertex needs no permutation or gradient.
- Coupling: One keyed permutation supplies the corner streams. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) stops after the first output word. Blend in X, Y then Z with the same quintic fade from [fadeGradientNoise](../../src/internal/gradient-noise/fadeGradientNoise.ts) wherever a pair contributes.
- Numerical decisions: Only exact zero offsets skip an axis. A fade rounded to one is insufficient reason to change the ordered `lerp`. The low four bits choose the gradient and the final value is clamped to [−1,1]. There are no certified signs.
- Approximation: The quintic and linear blends define the field. There is no fit, resampling or tolerance around a lattice boundary.

An interior point uses 9+8×7 = 65 integer products against 144 for eight independent full keyed triples. A face uses 37, an edge 23 and a vertex zero. A prepared key removes nine products from every nonvertex repeat. The [public guard](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) allows 65 on one interior point. Geometry still needs branch counts and independent eight-corner results at negative and boundary coordinates. The earlier selected run predates these paths.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts) prepares one origin and one fade per active axis. A [piece batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) provides the stream on the first nonvertex read. No gradient table survives a call. A seed or salt change requires a new key, while point edits alone leave it valid within the batch. Replay and undo need fresh field comparisons. No current count or consumer run exists.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public reader](../../src/material/AutoMovieGeometryMaterial.ts#L130) and [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) use [proceduralPattern](../../src/internal/procedural-material/proceduralPattern.ts) to clamp the scalar returned by [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts). [Admission](../../src/internal/model-validation/validateProceduralPattern.ts) checks operand counts, directions, octave settings and ramp order. The sampler returns a number with no findings channel. The [node cases](../../src/material/AutoMovieGeometryMaterial.test.ts#L265) and [random-cell case](../../src/material/AutoMovieGeometryMaterial.test.ts#L281) have no result on this revision.

`src/material/AutoMovieGeometryMaterial.test.ts#each node gives its value at the scaled point and the surface clamps the whole` checks scaled arithmetic, ordered ramp segments and final saturation. `src/material/AutoMovieGeometryMaterial.test.ts#a random node holds one number in a lattice cube and another in the next` checks a constant draw within one cube and a different draw in the next. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` detects evaluating the trailing factor of a zero product. The internal case `src/internal/procedural-material/evaluateProceduralPattern.test.ts#products skip trailing factors and share repeated profile reads at one point` counts profile reads. Missing public controls must isolate single-rank demand, serialized equivalent nodes, exact cancellation and endpoint-adjacent interpolation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The first coordinate read demands the point and three divisions, skipped for unit scale. Previously even a leading zero product paid for the sheet and scaling. A zero product omits remaining factors. A one-key ramp skips its argument. Shape builds, mass aggregation and appearance endpoint reads are zero.
- Shape construction: Coordinates use the declared direction dot product. Sum, product, extrema, length, floor and sine act on numbers without creating curves or faces.
- Spatial queries: Noise, random and cells read the specified place. Random uses the keyed first word at the floored coordinate. Matching cell sites share the two ranks of the conservative 27-cell search even when a different site intervenes.
- Coupling: Dependencies are evaluated on demand. The old last-floor and last-sine slots lost results across intervening nodes. A point-local map shares node references, including repeated nonadjacent profiles. Ordered reductions retain every occurrence and multiplicity.
- Numerical decisions: Use [binary64 sine and norm](../../src/internal/binary64/binary64Operations/index.ts) and ordered extrema. [proceduralRamp](../../src/internal/procedural-material/proceduralRamp.ts) returns exact keys and interpolates from the nearer endpoint on a regular segment. A span overflow, opposite nonzero signs or subnormal weight calls [exactRampValue](../../src/internal/procedural-material/exactRampValue.ts). The identity segment from −1e300 to 1e300 otherwise loses 0.25 when the normalized fraction rounds to one half. Align all five binary64 inputs in dyadic units, form the two weighted products and their sum as integers, then [round the quotient](../../src/internal/binary64/binary64Operations/roundDyadicQuotient.ts) once. This costs five decompositions and one quotient per exceptional blend, with no geometric sign predicates.
- Approximation: Linear interpolation between adjacent keys and constant extension outside are the declaration. The previous telescoping sum could lose a small last ordinate after a large earlier one. [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) now selects stored endpoints and mixes only the enclosing interval. For ordinates 1e20 then 1 this avoids cancellation at the second key. The float shader does not provide binary64 exact rational arithmetic. Consumer comparisons must respect the shader domain and precision.

For V distinct reached nonconstant nodes and E reads, each shared nonconstant child executes at most once. Constants still cost one read per occurrence. The maps take O(V) entries. A root cell directly calls [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) for F1 or F2. Nested cells share one pair across uses. A nested cell or random site converts four numbers to a string key, a nested noise site seven. Sine uses a numeric key. Equal arguments to two copied sine nodes need at most one sine call. Identical nested octave reads cost at most 65N integer products for N octaves against 130N for two complete interior evaluations. These bounds exclude map and string costs, so a net saving is unproven. An unshared walk executes a twice-used profile twice. K ≥ 2 ordered keys need at most ceil(log2(K−1)) interior splits and one blend against K−1 blends. The [leading-zero control](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) requires zero integer products and a positive count when enabled. It does not count point reads, distinct sites or ramp comparisons. Independent values and counts are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Values and cell pairs live for one point. The fixed seed, layer and three coordinates determine the pair even for separate rank nodes. Both zero signs produce the same lattice word and unsigned distance. Serialization breaks object identity. The evaluator also keys noise by its three arguments, layer, gain, lacunarity and count, random draws by layer and three floor words, and sine by its argument. Zero angles retain their own sign without a lookup. Other copied arithmetic can still execute per occurrence. [evaluateProceduralPattern.test](../../src/internal/procedural-material/evaluateProceduralPattern.test.ts) covers a shared profile. Geometry still needs public comparisons for separated reads and edits to seed, scale, tree and keys followed by undo. No same-revision verification has run.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public offset](../../src/material/AutoMovieGeometryMaterial.ts#L144), [samplePoint](../../src/internal/procedural-material/samplePoint.ts) and [Render’s shader setup](../../../render/src/internal/surface-shaders/applyProceduralSurfaceShading.ts#L80) use [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts) for a stable occurrence displacement in metres. A face has no such shift. The [integer reference](../../src/material/AutoMovieGeometryMaterial.test.ts#L643) includes an empty string and a surrogate pair. No same-revision outcome is available.

`src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` detects an incorrect UTF-16 fold or 64-feature spread through a BigInt reference. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` changes tile-1 to tile-2 and restores it, exposing dependence on prior calls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The same permutation supplies U, V and normal. It reads no geometry, mass, colour or sample coordinates.
- Shape construction: The result is a translation of the sampling position. No piece mesh is built or moved.
- Spatial queries: Occurrence identity determines the displacement without searching nearby pieces. Hash collisions are allowed.
- Coupling: [hashFnv1a32](../../src/internal/counter-random/hashFnv1a32.ts) folds UTF-16 code units in order. PCG3D mixes that word with the seed and the fixed piece stream 48. Each word scales by 64 feature widths over 2^32, so the exact coefficient is the word divided by 2^26.
- Numerical decisions: Computing the coefficient before multiplying by scale avoids an overflowing intermediate span of 64 times scale when a component is representable. Integer folding and the power-of-two division are exact. No sign predicates are involved.
- Approximation: The 64-feature spread is the sampling convention shared with Render. The CPU uses no interpolation or reduced-precision offset table.

An L-code-unit ID requires L+9 integer multiplications, three power-of-two scalings and three products by the feature scale. [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts) overwrites the local PCG tuple, so one tuple suffices against two when copying into a new result. Compare each component with independent UTF-16 folding and modular arithmetic near overflow. The public scales 0, 0.125 and 4 leave that boundary uncovered.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For P positive coordinate-dependent module probes, [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) uses one shift against P standalone folds and permutations, saving (P−1)(L+9) integer products. A coordinate-independent field skips the shift entirely. Render binds it once per setup. The [identifier edit and undo](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) still need same-revision comparison, as do seed and scale edits. No result persists across requests.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public layer reader](../../src/material/AutoMovieGeometryMaterial.ts#L167) calls [wearWeight](../../src/internal/procedural-material/wearWeight.ts) with a bind-pose point, layer, seed and caller-supplied distance or cosine. Convex and concave layers select the edge sign upstream. Facing uses alignment and everywhere uses noise alone. The [edge case](../../src/material/AutoMovieGeometryMaterial.test.ts#L424) and [inactive versus active count](../../src/material/AutoMovieGeometryMaterial.test.ts#L472) have no current result.

`src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` requires an out-of-band zero and an in-range edge weight. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` checks that only an active layer hashes noise. The internal case `src/internal/procedural-material/wearWeight.test.ts#wear skips unreachable noise and keeps the peak at subnormal coverage` detects a missing peak or a premature point read. Public tiny-distance and everywhere controls are missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Zero coverage returns before noise or point reads. Everywhere skips the measure. No geometry, edge search, mass or material colour is evaluated.
- Shape construction: Wear changes an attribute. No face, trim or displacement geometry is constructed.
- Spatial queries: The caller supplies the selected distance or alignment. The only lattice work is the gradient lookup on contributing layers.
- Coupling: For edges use the positive part of 1 − (distance / amount) / width. For facing and everywhere use the deficit of the cosine or centred noise from one, divided by amount. [smoothstep](../../src/internal/unit-step/smoothstep.ts) applies the cubic. Only edge and facing weights multiply the result by centred noise.
- Numerical decisions: At width 1, amount 1e-20 and distance 1e-18, subtracting both fractions from one previously rounded both to the peak. Dividing by amount first gives a distance ratio of 100 and zero weight. It also avoids forming width × amount, which can underflow. A positive subnormal amount still admits the peak. No exact predicates are needed.
- Approximation: The cubic defines the envelope. An explicit fractal overrides [WEAR_NOISE](../../src/internal/procedural-material/WEAR_NOISE.ts). The [shader](../../../render/src/internal/surface-shaders/applyWearShading.ts#L141) uses autoMovieWearCoverage and autoMovieWearBand with fixed cubic endpoints zero and one. This avoids coincident smoothstep endpoints after float rounding. Public and shader controls for small representable amounts remain open.

For zero coverage the bound is zero hash products against a positive interior nonlattice noise control. An active N-octave layer needs at most 65N. Compare edge, facing and everywhere against independent envelopes, including the subnormal case in [wearWeight.test](../../src/internal/procedural-material/wearWeight.test.ts). No current accuracy or count result exists.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call reads at most one field. The [default](../../src/internal/procedural-material/WEAR_NOISE.ts) shared with Render is frozen. No sampled result persists. Measure edits are irrelevant to everywhere. Width, noise, amount, point and seed edits and undo still need fresh comparisons with both explicit and default declarations.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public sample](../../src/material/AutoMovieGeometryMaterial.ts#L188) delegates to [sampleProceduralSurface](../../src/internal/procedural-material/sampleProceduralSurface.ts). [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) derives colour, roughness, height and value from one scalar. Only a reached projection asks for the object point or calls [samplePoint](../../src/internal/procedural-material/samplePoint.ts) for UV0 and normal offset. The [channel interpolation case](../../src/material/AutoMovieGeometryMaterial.test.ts#L244) and [mirror edit](../../src/material/AutoMovieGeometryMaterial.test.ts#L675) have no current run.

`src/material/AutoMovieGeometryMaterial.test.ts#colour, roughness and height lie between their two ends by the reported value` compares the red, blue, roughness and relief channels against the stated interpolation. `src/material/AutoMovieGeometryMaterial.test.ts#every kind repeats its samples bitwise, and another seed changes the colour at more than 90 % of the points` detects hidden draw state across five fields. `src/material/AutoMovieGeometryMaterial.test.ts#module UV samples agree with a prepared shift after a mirror edit and undo` compares complete piece and object records for both mirror signs. `packages/render/src/internal/material-textures/buildRenderMaterial.test.ts#compiles one procedural patch whose uniforms match the engine's CPU reference sample points` detects mismatched UV matrices, tile lengths or module shifts through the scalar consumer.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A constant or short-circuited field skips the coordinate callback. Objects skip sheet setup and faces skip module hashing. Previously a constant module still paid for a rotation and ID fold. Shape builds and mass aggregations remain zero.
- Shape construction: Rotation, signed scale, translation, tile size and optional module displacement change sampling coordinates only. The source mesh remains unchanged.
- Spatial queries: Only demanded cells nodes visit the bounded 27-cell neighbourhood. The transform itself requires no index or nearest-point search.
- Coupling: Rotate by negative degrees, then apply signed axis scales and offsets in turns before tile lengths in metres. The normal offset remains in metres. Add the occurrence displacement only for modules. [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) uses the resulting scalar for three linear colour channels, roughness and relief.
- Numerical decisions: [Paired sine and cosine](../../src/internal/binary64/binary64Operations/writeSineCosine.ts) share one angle reduction. An unrotated sheet uses U and V directly. Preserve signed scales for mirrors. Explicit scalar endpoint branches retain the exact channel endpoints. There are no orientation predicates.
- Approximation: Interpolation is defined by the authored endpoints. The CPU sampler does not fit a shader or approximate a displaced mesh. Shader rounding and octave filtering are outside this scalar result.

A rotated piece requires one paired evaluation against two separate reductions. At zero rotation the mapper also omits four rotation products and two additions per point. A coordinate-free module avoids L+9 integer products for an L-unit ID. Compare full records to independently transformed object-space samples. The [Render control](../../../render/src/internal/material-textures/buildRenderMaterial.test.ts#L282) uses four UVs and a 30-degree mirror, but checks the scalar through the CPU reader. Neither it nor the earlier 16-point working-tree case proves current shader agreement or counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback supplies the sampling point at most once per read. [Render’s library](../../../render/src/internal/scene-assembly/buildMaterialLibrary.ts#L49) requests only cited IDs through the [public forwarding module](../../src/operations/AutoMovieGeometryRenderMaterialOperations.ts). [prepareRenderMaterialTable](../../src/internal/render-material/prepareRenderMaterialTable.ts) scans zero models for an empty selection, otherwise visits each declaration once and resolves each requested group once, including missing groups, in request order. Its callback collects images once per participating model only with a texture owner. [resolveRenderMaterialCandidates](../../src/internal/render-material/resolveRenderMaterialCandidates.ts) provides the first conflicting model for recovery without a second selection. Missing controls must count declaration visits and callbacks and compare ordered missing and conflict faults with separate resolutions. This prepares material records, never sampled positions. [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) shares one mapper across a batch. Neither path stores a transform on the surface. Appearance edits request zero geometry builds. Compare transform, tile, sheet, ID, seed, pattern, scale and endpoint edits and undo against fresh results. No same-revision result is available.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralPiece

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public batch](../../src/material/AutoMovieGeometryMaterial.ts) reaches [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) through the [material](../../src/material/index.ts) and [package](../../src/index.ts#L6) barrels. It samples one admitted piece in input order. The [16-point module sequence](../../src/material/AutoMovieGeometryMaterial.test.ts#L675) makes scalar calls only. Geometry needs a direct public batch comparison for empty, face, module and repeated inputs. No batch pass is recorded.

`src/material/AutoMovieGeometryMaterial.test.ts#module UV samples agree with a prepared shift after a mirror edit and undo` supplies the repeated scalar module inputs and a mirror reversal. It cannot detect batch-only regressions. A public case is missing for A, B, A probes with equal coordinates in separate objects, independent output mutation, complete record order, one key per demanded stream, zero setup on empty or position-independent input and edit replay.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty list returns before any surface read. A first result reached without a coordinate cannot depend on any point, including through branch selection. Copy that record and its colour separately for later probes. No shape or mass calculations occur.
- Shape construction: [samplePoint](../../src/internal/procedural-material/samplePoint.ts) prepares a coordinate mapping. Neither face nor module mode reconstructs the mesh.
- Spatial queries: Only reached lattice nodes request a key. [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) keeps both distance ranks local to a point and uses separate writable words when a batch supplies the key. The sheet transform needs no hierarchy.
- Coupling: Coordinate-dependent points share one mapping, at most one paired angle evaluation and only for modules one ID offset. [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts), [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) and random nodes in [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) consume the same fixed-seed stream provider. Previously each interior probe repeated the seed permutation.
- Numerical decisions: Use the unsigned layer word, including wrap, as the index at a fixed seed. Scalar and batch paths preserve the same transform order and [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) interpolation. No exact sign test or tolerance merges points.
- Approximation: Each requested position follows the declared law. An unread position can be changed without affecting a reached node. No fitted surface, grid interpolation or coordinate rounding is used to share work.

For P > 1 coordinate-dependent module probes and an L-unit ID, setup uses L+9 integer products against P(L+9) in separate calls. For R requested stream keys spanning U distinct words, the batch performs R lookups and 9U key products against 9R. For D distinct probe addresses the mapper and field execute D times against P scalar evaluations, including nonconsecutive duplicate probes. Each additional duplicate skips its corner and feature products. A position-dependent batch spends three numeric conversions per address, P−1 lookups and D insertions. Original records back the index. A duplicate needs a new record and colour. The index is unnecessary for a singleton or a position-independent field. Empty, face and coordinate-free requests pay zero module hashes. A coordinate-free batch evaluates one field against P scalar reads. These are source bounds. Geometry still needs complete ordered records, independent controls, allocation counts and positive and skipped work on identical inputs.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One batch owns one lazy mapper, up to U key triples and D address entries. The address uses exact round-tripping strings for U, V and offset, distinguishing negative zero. All other dependencies belong to the fixed surface. A singleton uses a numeric seed with no stream map. Each new point has separate expression and rank state. The index dies before the caller receives the result and no writable colour is shared between output records. Compare after a mirror, tile, identifier, seed, scale or colour edit and undo, including changed colours with zero geometry work. No independent review or consumer run covers these changes.

- satisfied: false
