# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [package](../../src/index.ts#L6) and [material](../../src/material/index.ts) barrels expose the [word permutation](../../src/material/AutoMovieGeometryMaterial.ts#L30) through [pcg3d](../../src/internal/procedural-material/pcg3d.ts). Geometry uses it for both [proceduralKey](../../src/internal/procedural-material/proceduralKey.ts) and [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts). Neither consumer requires a generator with mutable state or an ordered sequence of draws. The first serves lattice fields and the second gives Render's [shader setup](../../../render/src/internal/surface-shaders/applyProceduralSurfaceShading.ts#L80) the place of a sheet on each piece. The [four reference triples](../../src/material/AutoMovieGeometryMaterial.test.ts#L28) check all channels, including the equivalent words −1 and 4294967295.

`src/material/AutoMovieGeometryMaterial.test.ts#PCG3D turns %j into the words of its definition` compares all three channels for (0,0,0), (3,5,7), (4294967295,0,2) and (−1,0,2). Reordering dependent channel updates or losing unsigned reduction changes the supplied words. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` compares two fresh calls at (1,2,3), but does not mutate the first tuple.

The source settles this answer. The cases of the consumers have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The public tuple needs all three words. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) also serves consumers that need only the first word, without building a result tuple for them. Neither path requests shapes or mass.
- Shape construction: No vertices, faces or joins participate in integer mixing.
- Spatial queries: The inputs already identify the lattice coordinate. There is no search or witness.
- Coupling: Three independent affine updates precede two ordered mixing rounds separated by a half-word XOR. Each round feeds the new first word to the second and both to the third. The first output has no dependency on the last two updates.
- Numerical decisions: `Math.imul` keeps the low 32 bits. Adding a signed product to an unsigned word stays below 2^33 in magnitude, so the sum is exact before unsigned reduction. No geometric signs are tested.
- Approximation: This is the integer law itself. Truncating the last round after its first word leaves that word unchanged.

[permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) writes the published law line by line: three products by 1664525 with the sum of 1013904223, three coupled products, the half-word XOR and three coupled products again. All steps are exact on words, so the source itself is the independent law and no rounding can separate the two. One complete result needs nine `imul` calls. A reader of the first word needs seven, against nine for a whole result. The reference triples state words that were not computed by this code.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[pcg3d](../../src/internal/procedural-material/pcg3d.ts) supplies a fresh tuple to [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts). A single keyed lookup can overwrite that tuple after copying the key words. A [batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) keeps read-only stream words separate from feature scratch. Every public call allocates its own tuple and no word outlives it, so writing into a result cannot change a later one, and an edit of a coordinate and its undo compute the words afresh. Three words cost less to compute than to find again.

The source settles this answer. No case writes into a result before the [replay](../../src/material/AutoMovieGeometryMaterial.test.ts#L474), and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public cell reader](../../src/material/AutoMovieGeometryMaterial.ts#L47) and [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) call [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) with a seed, layer and three lattice coordinates. Geometry returns only the first two distances in the [declared neighbourhood](../../../interface/src/material/IAutoMovieProceduralPattern.ts#L106). Coincident rounded origins still represent distinct entries. The [feature and midpoint case](../../src/material/AutoMovieGeometryMaterial.test.ts#L169) and [unpruned scan](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) have not run since the evaluator last changed and await an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#stone has a point in each cube and a joint half way between two of them` checks zero distance at known features and equal ranks at uncrowded midpoints. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` detects a false box rejection by comparing both distances and counts total integer multiplications.

A seed, a stream and a finite place give the distances to the two nearest features. This is a reproducible binary64 draw that reads no mesh, surface or GPU state, so Geometry owns it. Render draws the same declared field in its shader, which is its own work. The rank nodes of any pattern and a direct reader of distances use one search. Its extent of 27 cubes covers every feature within one lattice unit, and no rule depends on what the cells depict.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Maintain two squared ranks without sorting or retaining a list of features. No shape or mass work occurs. A second zero square ends traversal because no smaller square can occur and all features with vanishing squares coincide.
- Shape construction: A feature is its rounded lattice origin plus three unsigned fractions in [0,1). Enclosing each rounded sum between its origin and the rounded origin plus one includes points rounded onto the upper face.
- Spatial queries: [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) visits the centre, faces, edges and corners. The centre interval has gap zero. On the negative side use max(0, x − ((floor(x) − 1) + 1)) and on the positive side max(0, floor(x) + 1 − x), with the same rounding as feature placement. Monotonicity of rounding, squaring nonnegative gaps and ordered addition bounds the computed feature square from below. For a pair or F2, skip only strict excess over the second square. A standalone F1 uses the first square instead. An equal minimum fills the second rank. There are no witness IDs to order.
- Coupling: The six face gaps serve all boxes. Each surviving feature uses one permutation and updates both ranks. Previously the scan took a norm for every survivor and reconstructed a cutoff from its successor. Ranking the radicands removes those repeated operations.
- Numerical decisions: Every rounded feature coordinate is a multiple of 2^-32. Two distinct features cannot both be within a few multiples of 2^-450 of one point. At squared distance at most 3 × 2^-900 retain one [scaled norm](../../src/internal/binary64/binary64Operations/hypotBinary64.ts) for all such coincident candidates, including underflowed squares. Above that bound at least one component exceeds 2^-450 and the local offsets cannot reach the large scaling branch. The ordinary norm uses exactly the ranked sum before its monotone square root. Exact predicate count is zero.
- Approximation: No distance fit or enlarged search replaces the 27 hashed points. The one-unit guarantee outside the neighbourhood relies on distinct unit lattice origins. At collapsed binary64 origins the comparison is with the declared rounded scan.

For H surviving features, at most 27 box visits and H feature tests need six face squares and 9(1+H) integer products on a scalar call. A full scan using one shared key costs 252 integer products and 27 norms. At most two distinct returned ranks need roots, versus H before deferral. A batch with an existing key pays 9H products. The root of a single cells expression bypasses the site map and requests one distance. A first-rank hit at the central feature stops after one candidate while a full pair needs at least two. The second-rank path omits the first root unless the tiny norm needs scaling. The [public sweep](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) compares 64 points and signed powers 52, 53, 54 and 60 to a scan using the public hash and host norm within 1e-14.

`src/material/AutoMovieGeometryMaterial.test.ts#cells give the two nearest of 27 features, equal where cubes share one rounded origin` compares both ranks with features that BigInt words place and a full sort orders, and requires equal ranks where three cubes round to one origin. A dropped cube, a tie counted once or a cut that is not strict changes them. `src/material/AutoMovieGeometryMaterial.test.ts#a first rank at a feature tests one cube and a pair fewer than all` bounds the first rank by 18 products, which the pair on the same places exceeds, and the pair by the 252 of a full scan. `src/internal/procedural-material/readProceduralCellRank.test.ts#a distance whose square vanishes keeps its length in either rank reader` solves the permutation for a stream with a feature on a lattice corner and reads it from 1e-200 away. `src/internal/procedural-material/readProceduralCellRank.test.ts#only a returned rank takes a root` allows one root for each rank, against 27 for a scan of lengths.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The [public pair](../../src/internal/procedural-material/proceduralCells.ts) supplies a fresh two-slot output to the shared rank reader. A scalar call copies the key words before reusing its tuple. A batch gives each scan separate writable scratch. [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) keeps the rank pair of a second-rank read for every later read with the same layer and position at that point, and asks for the first distance alone where a first rank comes first. There is no index to refit: a lattice coordinate gives its feature directly, and a table of features would need one entry per cube that is read. Nothing outlives the call, so an edit of the seed, layer or position and its undo scan afresh.

The source settles this answer. The case that counts rank reads behind other layers has not run, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public octave reader](../../src/material/AutoMovieGeometryMaterial.ts#L65), [wearWeight](../../src/internal/procedural-material/wearWeight.ts) and [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) use [proceduralFractal](../../src/internal/procedural-material/proceduralFractal.ts) for normalized noise. The [declaration](../../../interface/src/material/IAutoMovieProceduralPattern.ts#L60) gives octave k stream layer + k. Skipping an octave never advances any other stream. The [empty sum and octave edit](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) have not run since the evaluator last changed and await an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` checks zero for the empty extension and a changed result after reducing the octave count to two, followed by exact replay. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` detects a nonzero lattice value or a range violation.

A seed, an octave declaration and a place give one weighted mean of noise within [−1, 1]. It is binary64 arithmetic on seeded draws, so Geometry owns it, and Render sums the octaves of a drawn surface in its shader. Pattern nodes read it in features and wear layers in widths of the layer. The count, lacunarity, gain and stream all come from the declaration. The rescaling thresholds come from the binary64 range, and none belongs to a material.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The origin stays on the lattice at every frequency. Integer coordinates and integer lacunarity also give zero for every octave. Both return before any gradient work. Otherwise zero-weight tails stop and silent octaves with positive weights still contribute to normalization. Shape and mass counts are zero.
- Shape construction: Octaves change sampling frequency without creating any surface representation.
- Spatial queries: Neighbour selection belongs to [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts). No distance ranking or hierarchy is needed.
- Coupling: The frequency follows lacunarity. For gain at most one, multiply the previous amplitude by gain. For gain above one divide both preceding sums by gain before adding a sample with unit weight. This divides the weighted sum and its denominator by the same highest power of gain and keeps each bounded by the octave count.
- Numerical decisions: At octave 1024 with lacunarity 2, frequency can overflow before a small point times frequency does. Move 512 binary exponents from the frequency into the point per shift, at most twice for a product below 2^2048. For shrinking frequency at least 2^-1022 times lacunarity at least 2^-1074, three reverse shifts suffice to restore normal range. This preserves the product while the shifted operands are representable. A decaying weight rounded to zero cannot recover. If doubling a maximum coordinate overflows while another coordinate remains fractional, forming the fractional part directly would subtract infinities. The product has at most 106 significant bits, so an overflow has zero fraction and its integer is divisible by 2^32. The local latticeCoordinate uses zero for that component only. No sign predicate participates.
- Approximation: No octave fit or frequency cutoff is applied. Growing gain uses normalized partial sums to avoid infinity divided by infinity. The [shader](../../../render/src/internal/surface-shaders/PROCEDURAL_NOISE_GLSL.ts#L43) now divides both sums by growing gain before each subsequent octave, retaining pixel-footprint attenuation in the numerator and full amplitude in the denominator. This answer covers the binary64 sum and claims no agreement of the drawn shader, whose experiment `.wiki/engine/ae30-g08-plan.md` states.

For N positive requested octaves and A nonlattice reads, a scalar call needs at most 65A integer products and N−1 frequency steps. Each step has at most three additional multiplications to rescale the frequency and three coordinate shifts per rescaling. An eager loop issues N noise calls and N updates even for the integral lattice case, which now takes zero. The [statistics case](../../src/material/AutoMovieGeometryMaterial.test.ts#L344) checks the lattice mean and range.

`src/material/AutoMovieGeometryMaterial.test.ts#octaves add up to their weighted mean where weights, frequencies and layers leave their range` compares the sum with one that gives each octave its own weight over the greatest and its own noise from BigInt words. Its inputs are 600 octaves of gain 4, a frequency that passes 2^1023 over a subnormal place, one that falls to 2^-1200, a coordinate that doubles past the range and a layer that wraps to zero. An infinite weight, a lost frequency or an unwrapped stream changes the mean. `src/material/AutoMovieGeometryMaterial.test.ts#octaves without weight and places on the lattice read no noise` allows 65 products for each of 8 and 16 octaves, 65 in all at gain zero and none at a lattice place, against 144 an octave for eight whole triples.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The recurrence keeps only the current point, frequency, amplitude and sums. A [piece batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) shares each demanded seed and layer word triple across points, never the preceding octave's sample. Nothing outlives the call, so an edit of the point, seed, layer, octave count, gain or lacunarity and its undo compute the sum afresh.

The source settles this answer. No case compares an undo of each input, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public frame](../../src/material/AutoMovieGeometryMaterial.ts#L86), [createProceduralFractal](../../src/internal/procedural-material/createProceduralFractal.ts) and [createProceduralRings](../../src/internal/procedural-material/createProceduralRings.ts) use [proceduralFrame](../../src/internal/procedural-material/proceduralFrame.ts) for unrelated sampling axes. [Weave](../../src/internal/procedural-material/createProceduralWeave.ts) uses only the axis and [transverse direction](../../src/internal/procedural-material/proceduralAcross.ts). The threshold is the published reference convention. The [orthogonality case](../../src/material/AutoMovieGeometryMaterial.test.ts#L426), [near-pole sweep](../../src/material/AutoMovieGeometryMaterial.test.ts#L637) and [equality control](../../src/material/AutoMovieGeometryMaterial.test.ts#L645) pass on the present source and await an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` checks unit lengths and pairwise dot products. `src/material/AutoMovieGeometryMaterial.test.ts#proceduralFrame uses sampling X only below the one microradian cross threshold` detects a reversed transverse sign on both sides of the switch. `src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` requires Z at exact equality. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` would expose lost normalization at scales 1e-200, 1e200 and 1e308.

A nonzero axis gives three unit vectors: the axis, a direction across it and their normal. This is vector math without a part, a mesh or a drawing, so Geometry owns it. A stretched field uses all three, rings use the two transverse ones, and an author who writes pattern nodes by hand gets the same directions from the public call. The switch of the reference depends on the sine between the axis and Z alone, so it holds for an axis of any length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One axis and two transverse directions are required. No part, geometry build or mass aggregation participates.
- Shape construction: The cross products define orientation only. There is no surface tessellation to simplify or trim.
- Spatial queries: The reference is fixed by a sine comparison, with no nearest-neighbour search.
- Coupling: Normalize the input once and measure the XY length, which equals the length of the cross with Z. Select the reference before forming one transverse cross. Only the X branch needs another norm. The final cross fixes handedness for consumers of the normal.
- Numerical decisions: The scaled tuple normalization in [unit](../../src/internal/vectors/tuple3/unit.ts) protects the input direction. With unit along, the first length is the sine to Z. Strictly below 1e-6 the X cross has length at least sqrt(1−1e-12) in real arithmetic. At equality Z remains selected. No exact orientation predicate is used.
- Approximation: No fitted rotation is applied. Length and dot products alone miss a sign reversal, so compare the ordered vectors including the sign of across and the cross defining normal.

For the Z branch the transverse norm count is one against two when the selected vector is normalized afresh. The fallback takes two norms but only one transverse cross against two previously. Weave saves a further cross and its tuple by omitting the normal. The public sweep across the threshold and axes from `1e-200` through `1e308` passes with the norm reuse. Two crosses are written in the source without a loop or a branch that adds one.

`src/material/AutoMovieGeometryMaterial.test.ts#a frame is the basis of its axis on both references, from no more roots than it has lengths` compares all nine components with bases worked out by hand for (0, 2, 0), (3, −4, 12), (0, 0, 7) and (0, 0, −5). A reversed across, a left-handed normal or the other reference changes a sign that lengths and dot products miss. It allows two roots with Z and three with X, against four for a frame that measures each vector afresh.

The source settles this answer. The new case has not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each builder stores directions derived from one frame in the nodes. No axis or frame survives as mutable shared state. Axis edits require a new basis. Seed, colour and roughness are unread, so their edits ask for no basis. Every result holds new tuples and nothing is retained, so an undo of the axis computes its basis afresh. The points of a field read the directions stored in the declaration and never form a basis.

The source settles this answer. No case compares a restored axis on both reference branches, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public hash](../../src/material/AutoMovieGeometryMaterial.ts#L97) delegates to [proceduralHash](../../src/internal/procedural-material/proceduralHash.ts). [proceduralKey](../../src/internal/procedural-material/proceduralKey.ts) separates the seed and stream for lattice, gradient and random reads. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) writes the three channels into the spent key tuple. The [three-seed BigInt control](../../src/material/AutoMovieGeometryMaterial.test.ts#L645) checks negative and maximum words. It passes on the present source and awaits an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` compares every channel to independent modular products across three seeds. `src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` checks that changing the seed changes the output while replaying the original input reproduces it. Neither measures scratch isolation in a batch.

A seed, a stream and a lattice cell give three reproducible words, which Geometry owns as a seeded draw. The public call joins the two steps that the lattice readers use apart, since a batch prepares the key once. A caller with one cell therefore gets the words that noise, cells and random nodes read there. Every 32-bit word is admitted for each input, negative cells included, and no value is reserved for a purpose or a caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The public operation returns three words. A random scalar consumes only the first final word. Neither consumer prepares a shape or aggregates mass.
- Shape construction: A lattice address is data, with no face construction or geometric approximation.
- Spatial queries: The caller supplies the integer coordinates directly. No bounds or spatial traversal apply.
- Coupling: Mix seed, salt and `0x9e3779b9` once. XOR each coordinate with its key channel before the second permutation. The salt constant is the floor of 2^32 divided by the golden ratio, a stream convention.
- Numerical decisions: Bitwise XOR and unsigned conversion preserve the low 32 bits of negative coordinates. The mixer reduces each multiply-add to a word. No geometric predicate or root test participates.
- Approximation: Exact modular words are required. No statistical estimate substitutes for channel equality.

The complete hash uses 18 integer products. The random-node path uses 9+7, against 18 for a triple whose last two words nobody reads. Both permutations are the exact word law of [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts), and XOR with a key channel is exact on words, so no rounding can separate the result from its definition. The [three-seed control](../../src/material/AutoMovieGeometryMaterial.test.ts#L645) compares every channel with separate BigInt arithmetic modulo 2^32, for negative and maximum words.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A single lookup prepares one key and performs one coordinate permutation. [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts) and [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) hoist the key over their own corners and cells. [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) shares it across probes at a fixed seed, indexing by the unsigned layer word. Changing salt or seed changes the key. Coordinate edits affect only the second input. The result is a new tuple and no key outlives the call or its batch, so an undo computes the words afresh. The [seed replay](../../src/material/AutoMovieGeometryMaterial.test.ts#L426) restores the seed and expects the first words.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [material reader](../../src/material/AutoMovieGeometryMaterial.ts#L114) delegates to [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts). Fractal fields and wear read this seeded scalar. The [81-corner slope case](../../src/material/AutoMovieGeometryMaterial.test.ts#L38) and [face continuity case](../../src/material/AutoMovieGeometryMaterial.test.ts#L344) check it. Neither has run on the present source.

`src/material/AutoMovieGeometryMaterial.test.ts#the noise rises from each lattice corner along two of the three axes, as Perlin's twelve gradients do` checks gradient lengths and integer slopes. `src/material/AutoMovieGeometryMaterial.test.ts#every procedural kind spreads its pattern value over [0, 1] the way its definition says, and the gradient noise beneath them is zero on the lattice and continuous across it` detects a jump across a lattice face. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` would detect computing complete keyed triples at every interior corner through its 65-product bound.

A seed, a stream and a finite place give one value of gradient noise. The law is the published one, evaluated in binary64 without a surface or GPU state, so Geometry owns it. Render evaluates its own form in the shader. One octave of any fractal and a direct reader use the same call. The only special places are integral coordinates, where the zero offset removes corners, and they follow from the lattice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Evaluate only corners that can affect the ordered blend. At an integer coordinate the zero fade selects the near plane. At three integer coordinates the dot product is zero. No shape build or mass calculation contributes.
- Shape construction: Corner gradients are signed coordinate pairs selected by four bits. They define a scalar field without mesh interpolation.
- Spatial queries: Floor selects the cube directly. With D nonintegral coordinates at most 2^D corners contribute. The exact lattice vertex needs no permutation or gradient.
- Coupling: One keyed permutation supplies the corner streams. [permutePcg3d](../../src/internal/procedural-material/permutePcg3d.ts) stops after the first output word. Blend in X, Y then Z with the same quintic fade from [fadeGradientNoise](../../src/internal/gradient-noise/fadeGradientNoise.ts) wherever a pair contributes.
- Numerical decisions: Only exact zero offsets skip an axis. A fade rounded to one is insufficient reason to change the ordered `lerp`. The low four bits choose the gradient and the final value is clamped to [−1,1]. There are no certified signs.
- Approximation: The quintic and linear blends define the field. There is no fit, resampling or tolerance around a lattice boundary.

An interior point uses 9+8×7 = 65 integer products against 144 for eight independent full keyed triples. A face uses 37, an edge 23 and a vertex zero. A prepared key removes nine products from every nonvertex repeat. The [public guard](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) allows 65 on one interior point.

`src/material/AutoMovieGeometryMaterial.test.ts#noise is the faded sum of eight corners and asks only for the corners that weigh anything` compares eight places inside cubes and on faces, edges and a vertex, on both sides of zero and under three seeds, with the weighted sum over all eight corners. That sum takes the gradients from the vectors in Perlin's paper and the words from BigInt arithmetic. A wrong gradient, a skipped corner that weighs something or a swapped axis changes it. The case allows 65, 37, 23 and 0 products by the number of integral coordinates, against 144 for eight whole triples.

The source settles this answer. The new case has not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts) prepares one origin and one fade per active axis. A [piece batch](../../src/internal/procedural-material/sampleProceduralPiece.ts) provides the stream on the first nonvertex read. No gradient table survives a call. A seed or salt change requires a new key, while another point of the batch reads the same one. A scalar call retains nothing, so an edit and its undo compute the noise afresh. The gradients follow from four bits by two choices, which a table would not shorten.

The source settles this answer. The case that counts the keys of a batch has not run, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public reader](../../src/material/AutoMovieGeometryMaterial.ts#L130) and [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) use [proceduralPattern](../../src/internal/procedural-material/proceduralPattern.ts) to clamp the scalar returned by [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts). [Admission](../../src/internal/model-validation/validateProceduralPattern.ts) checks operand counts, directions, octave settings and ramp order. The sampler returns a number with no findings channel. The [node cases](../../src/material/AutoMovieGeometryMaterial.test.ts#L267) and [random-cell case](../../src/material/AutoMovieGeometryMaterial.test.ts#L283) have not run since the evaluator last changed and await an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#each node gives its value at the scaled point and the surface clamps the whole` checks scaled arithmetic, ordered ramp segments and final saturation. `src/material/AutoMovieGeometryMaterial.test.ts#a random node holds one number in a lattice cube and another in the next` checks a constant draw within one cube and a different draw in the next. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` detects evaluating the trailing factor of a zero product. The internal case `src/internal/procedural-material/evaluateProceduralPattern.test.ts#products skip trailing factors and share repeated profile reads at one point` counts profile reads.

A pattern, seed, scale and place in metres give the value of the declared field there. Geometry owns this headless binary64 reading of the shared declaration, and Render owns its compilation into a shader. The evaluator knows node types only. Noise, cells, random draws, sums, ramps and waves in any nesting take the same path, so a tree written by hand and one from a builder are read alike. No branch names a material.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The first coordinate read demands the point and three divisions, skipped for unit scale. Previously even a leading zero product paid for the sheet and scaling. A zero product omits remaining factors. A one-key ramp skips its argument. Shape builds, mass aggregation and appearance endpoint reads are zero.
- Shape construction: Coordinates use the declared direction dot product. Sum, product, extrema, length, floor and sine act on numbers without creating curves or faces.
- Spatial queries: Noise, random and cells read the specified place. Random uses the keyed first word at the floored coordinate. A nested first rank prunes against the first distance alone. A second rank finds both, and a later read of either at that site takes it from there even when a different site intervenes.
- Coupling: Dependencies are evaluated on demand. The old last-floor and last-sine slots lost results across intervening nodes. A point-local map shares node references, including repeated nonadjacent profiles. Ordered reductions retain every occurrence and multiplicity.
- Numerical decisions: Use [binary64 sine and norm](../../src/internal/binary64/binary64Operations/index.ts) and ordered extrema. [proceduralRamp](../../src/internal/procedural-material/proceduralRamp.ts) returns exact keys and interpolates from the nearer endpoint on a regular segment. A span overflow, opposite nonzero signs or subnormal weight calls [exactRampValue](../../src/internal/procedural-material/exactRampValue.ts). The identity segment from −1e300 to 1e300 otherwise loses 0.25 when the normalized fraction rounds to one half. Align all five binary64 inputs in dyadic units, form the two weighted products and their sum as integers, then [round the quotient](../../src/internal/binary64/binary64Operations/roundDyadicQuotient.ts) once. This costs five decompositions and one quotient per exceptional blend, with no geometric sign predicates. A coordinate whose division, products or partial sums leave the normal range uses [exactProceduralProjection](../../src/internal/procedural-material/exactProceduralProjection.ts), which forms the dot product in dyadic units and rounds its quotient by the feature size once. Opposite products can then cancel to a representable projection. Ordinary points pay only the range tests.
- Approximation: Linear interpolation between adjacent keys and constant extension outside are the declaration. The previous telescoping sum could lose a small last ordinate after a large earlier one. [Render](../../../render/src/internal/surface-shaders/proceduralPatternGlsl.ts) now selects stored endpoints and mixes only the enclosing interval. For ordinates 1e20 then 1 this avoids cancellation at the second key. The float shader does not provide binary64 exact rational arithmetic. Consumer comparisons must respect the shader domain and precision.

For V distinct reached nonconstant nodes and E reads, each shared nonconstant child executes at most once. Constants still cost one read per occurrence. The maps take O(V) entries. A root cell directly calls [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) for F1 or F2. A nested lattice read is compared directly with the sites already read at the point, first by X, so another place usually costs one comparison. S distinct sites cost at most S(S−1)/2 such steps and S records. A noise read off the lattice costs at least 23 integer products, for its key and two corners, so the steps stay below the products up to 46 sites. A first rank that is read before the second at one site searches twice, which no builder declares. A random node draws again, since its one permutation is no dearer than a lookup. Sine uses its argument as key. Equal arguments to two copied sine nodes need at most one sine call. Identical nested octave reads cost at most 65N integer products for N octaves and seven comparisons against 130N for two complete interior evaluations. An unshared walk executes a twice-used profile twice. K ≥ 2 ordered keys need at most ceil(log2(K−1)) interior splits and one blend against K−1 blends. The [leading-zero control](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) requires zero integer products and a positive count when enabled. It has not run since the evaluator last changed.

Five cases in `src/internal/procedural-material/evaluateProceduralPattern.test.ts` compare the evaluator with a walk of the same tree that shares nothing and computes noise, distances and ramps by other formulas.

- `src/internal/procedural-material/evaluateProceduralPattern.test.ts#serialized copies of a noise read its corners once, also behind other sites` allows 65 products for each of 4 and 8 sites that are all read twice, which separate reads exceed. A pair that differs in one setting or one coordinate must keep two values, which detects a comparison of sites that leaves a field out.
- `src/internal/procedural-material/evaluateProceduralPattern.test.ts#both cell ranks are right in either order, and a second rank supplies the first` detects a pair that is read in the wrong order or searched again behind other layers.
- `src/internal/procedural-material/evaluateProceduralPattern.test.ts#a point is asked for once by all coordinates and never by a branch that is skipped` allows one point for 4 and 8 projections and none for a zero product or a ramp of one key.
- `src/internal/procedural-material/evaluateProceduralPattern.test.ts#a projection keeps its value where a quotient, a product or a partial sum leaves the range` states four values by powers of two, which ordinary products turn into infinity, NaN or zero.
- `src/internal/procedural-material/evaluateProceduralPattern.test.ts#a ramp finds its interval by halving and blends exactly across cancelling and overflowing spans` allows 26 reads of 1025 keys and 28 of 2049, which a scan exceeds, and requires the identity between ends of −1e300 and 1e300, −2^1023 and 2^1023, and 0 and 2^1000.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Values and cell distances live for one point. The fixed seed, layer and three coordinates determine the distances even for separate rank nodes. Both zero signs produce the same lattice word and unsigned distance. Serialization breaks object identity. The evaluator also finds noise by its three arguments, layer, gain, lacunarity and count, and sine by its argument. Separate copies of a random node draw separately and agree because the draw depends only on the seed, layer and three floor words. Zero angles retain their own sign without a lookup. Other copied arithmetic can still execute per occurrence. [evaluateProceduralPattern.test](../../src/internal/procedural-material/evaluateProceduralPattern.test.ts) covers a shared profile. The map and lists are made inside the call and end with it, so no edit of the seed, scale, tree or keys can meet an old value, and an undo evaluates the field afresh.

The reads justify the lists. [Joints](../../src/internal/procedural-material/createProceduralJoints.ts) ask for the second and then the first rank at one site, so one search serves both. [Rings](../../src/internal/procedural-material/createProceduralRings.ts) square one wave, and a serialized copy names its noise twice, so the list saves the second read whole: 260 integer products for four octaves inside a cell. A pattern that reads one noise site makes one record of five fields and no comparison, beside a read of at least 23 products off the lattice. Root nodes and random nodes make no record.

The source settles this answer. The cases that count the reads of a serialized copy and of a shared profile have not run since the evaluator last changed, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public offset](../../src/material/AutoMovieGeometryMaterial.ts#L144), [samplePoint](../../src/internal/procedural-material/samplePoint.ts) and [Render's shader setup](../../../render/src/internal/surface-shaders/applyProceduralSurfaceShading.ts#L80) use [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts) for a stable occurrence displacement in metres. A face has no such shift. The [integer reference](../../src/material/AutoMovieGeometryMaterial.test.ts#L645) includes an empty string and a surrogate pair. It passes on the present source, and Render's cases have not run on it.

`src/material/AutoMovieGeometryMaterial.test.ts#keyed words and piece displacements agree with integer arithmetic` detects an incorrect UTF-16 fold or 64-feature spread through a BigInt reference. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` changes tile-1 to tile-2 and restores it, exposing dependence on prior calls. Any text serves as an identity, and the spread of 64 features follows from the 32-bit coordinates of a shader, not from a piece.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The same permutation supplies U, V and normal. It reads no geometry, mass, colour or sample coordinates.
- Shape construction: The result is a translation of the sampling position. No piece mesh is built or moved.
- Spatial queries: Occurrence identity determines the displacement without searching nearby pieces. Hash collisions are allowed.
- Coupling: [hashFnv1a32](../../src/internal/counter-random/hashFnv1a32.ts) folds UTF-16 code units in order. PCG3D mixes that word with the seed and the fixed piece stream 48. Each word scales by 64 feature widths over 2^32, so the exact coefficient is the word divided by 2^26.
- Numerical decisions: Computing the coefficient before multiplying by scale avoids an overflowing intermediate span of 64 times scale when a component is representable. Integer folding and the power-of-two division are exact. No sign predicates are involved.
- Approximation: The 64-feature spread is the sampling convention shared with Render. The CPU uses no interpolation or reduced-precision offset table.

An L-code-unit ID requires L+9 integer multiplications, three power-of-two scalings and three products by the feature scale. [proceduralPieceOffset](../../src/internal/procedural-material/proceduralPieceOffset.ts) overwrites the local PCG tuple, so one tuple suffices against two when copying into a new result. A word is below 2^32 and its product with 2^-26 is exact, so each component is its true value rounded once, on the product with the scale. It overflows only where the true offset does. Scaling the span first would overflow for a word near zero at a scale above 2^1018. The [integer reference](../../src/material/AutoMovieGeometryMaterial.test.ts#L645) compares the fold and the words with separate BigInt arithmetic at the scales 0, 0.125 and 4.

The source settles this answer. No case uses a scale near overflow, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For P positive coordinate-dependent module probes, [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) uses one shift against P standalone folds and permutations, saving (P−1)(L+9) integer products. A coordinate-independent field skips the shift entirely. Render binds it once per setup. No result persists across requests, so an edit of the seed, identity or scale and its undo compute the offset afresh. The public case restores an [identifier](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) and expects the first offset.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public layer reader](../../src/material/AutoMovieGeometryMaterial.ts#L167) calls [wearWeight](../../src/internal/procedural-material/wearWeight.ts) with a bind-pose point, layer, seed and caller-supplied distance or cosine. Convex and concave layers select the edge sign upstream. Facing uses alignment and everywhere uses noise alone. The [edge case](../../src/material/AutoMovieGeometryMaterial.test.ts#L426) and [inactive versus active count](../../src/material/AutoMovieGeometryMaterial.test.ts#L474) await an independent review. The first passes on the present source, and the second has not run since the pattern evaluator last changed.

`src/material/AutoMovieGeometryMaterial.test.ts#proceduralHash, proceduralFrame, proceduralPieceOffset, and wearWeight hold across unrelated axes, coordinates, and scales` requires an out-of-band zero and an in-range edge weight. `src/material/AutoMovieGeometryMaterial.test.ts#prunes cellular boxes, avoids redundant hashing and allocations, handles extreme scales, and preserves edit/undo parity` checks that only an active layer hashes noise. The internal case `src/internal/procedural-material/wearWeight.test.ts#wear skips unreachable noise and keeps the peak at subnormal coverage` detects a missing peak or a premature point read.

One declared layer, its measure, a seed and a point at rest give the weight of that layer. Geometry owns this scalar law in binary64. Render's [applyWearShading](../../../render/src/internal/surface-shaders/applyWearShading.ts) takes the default noise from Geometry and weighs the layers in its shader. The function finds no edge and no normal itself: the caller supplies the distance or cosine, so the weight holds for any surface that can state one. Coverage, width and noise come from the layer. The default noise is one declaration for all layers that state none.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Zero coverage returns before noise or point reads. Everywhere skips the measure. No geometry, edge search, mass or material colour is evaluated.
- Shape construction: Wear changes an attribute. No face, trim or displacement geometry is constructed.
- Spatial queries: The caller supplies the selected distance or alignment. The only lattice work is the gradient lookup on contributing layers.
- Coupling: For edges use the positive part of 1 − (distance / amount) / width. For facing and everywhere use the deficit of the cosine or centred noise from one, divided by amount. [smoothstep](../../src/internal/unit-step/smoothstep.ts) applies the cubic. Only edge and facing weights multiply the result by centred noise.
- Numerical decisions: At width 1, amount 1e-20 and distance 1e-18, subtracting both fractions from one previously rounded both to the peak. Dividing by amount first gives a distance ratio of 100 and zero weight. It also avoids forming width × amount, which can underflow. A positive subnormal amount still admits the peak. No exact predicates are needed.
- Approximation: The cubic defines the envelope. An explicit fractal overrides [WEAR_NOISE](../../src/internal/procedural-material/WEAR_NOISE.ts). The [shader](../../../render/src/internal/surface-shaders/applyWearShading.ts#L141) uses autoMovieWearCoverage and autoMovieWearBand with fixed cubic endpoints zero and one. This avoids coincident smoothstep endpoints after float rounding. This answer covers the binary64 weight and claims no agreement of the drawn shader.

For zero coverage the bound is zero hash products against a positive interior nonlattice noise control. An active N-octave layer needs at most 65N. The subnormal case in [wearWeight.test](../../src/internal/procedural-material/wearWeight.test.ts) passes on the present source.

`src/material/AutoMovieGeometryMaterial.test.ts#wear follows the cubic of its distance, facing or noise down to coverages that vanish beside one` states ten weights by hand at a lattice place, where the noise is one half. They include a distance of 1e-18 at an amount of 1e-20, whose weight is zero, and half that amount away, whose weight is a quarter. Subtracting either fraction from one first gives one half for both. Off the lattice it compares three amounts of each kind with the cubic times a separate octave sum. With every second probe out of reach it allows half the noise of a run that reads all.

The source settles this answer. The new case has not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call reads at most one field. The [default](../../src/internal/procedural-material/WEAR_NOISE.ts) shared with Render is frozen. No sampled result persists, so an edit of the width, noise, amount, point, seed or measure and its undo weigh the layer afresh. A layer everywhere does not read the measure.

The source settles this answer. No case compares an undo with explicit and default noise, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public sample](../../src/material/AutoMovieGeometryMaterial.ts#L188) delegates to [sampleProceduralSurface](../../src/internal/procedural-material/sampleProceduralSurface.ts). [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) derives colour, roughness, height and value from one scalar. Only a reached projection asks for the object point or calls [samplePoint](../../src/internal/procedural-material/samplePoint.ts) for UV0 and normal offset. The [channel interpolation case](../../src/material/AutoMovieGeometryMaterial.test.ts#L246) and [mirror edit](../../src/material/AutoMovieGeometryMaterial.test.ts#L677) have not run since the evaluator last changed and await an independent review.

`src/material/AutoMovieGeometryMaterial.test.ts#colour, roughness and height lie between their two ends by the reported value` compares the red, blue, roughness and relief channels against the stated interpolation. `src/material/AutoMovieGeometryMaterial.test.ts#every kind repeats its samples bitwise, and another seed changes the colour at more than 90 % of the points` detects hidden draw state across five fields. `src/material/AutoMovieGeometryMaterial.test.ts#module UV samples agree with a prepared shift after a mirror edit and undo` compares complete piece and object records for both mirror signs. `packages/render/src/internal/material-textures/buildRenderMaterial.test.ts#compiles one procedural patch whose uniforms match the engine's CPU reference sample points` detects mismatched UV matrices, tile lengths or module shifts through the scalar consumer.

An admitted surface and one place give its colour, roughness, relief height and field value. Geometry owns this headless binary64 record, which needs no renderer, and Render draws the same declaration in its shader. Objects in space, faces with sheet coordinates and repeated modules share one evaluation and differ only in how a place is found. All five numbers follow from one scalar, so none asks for work of its own. The function reads no name of a material, garment or model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A constant or short-circuited field skips the coordinate callback. Objects skip sheet setup and faces skip module hashing. Previously a constant module still paid for a rotation and ID fold. Shape builds and mass aggregations remain zero.
- Shape construction: Rotation, signed scale, translation, tile size and optional module displacement change sampling coordinates only. The source mesh remains unchanged.
- Spatial queries: Only demanded cells nodes visit the bounded 27-cell neighbourhood. The transform itself requires no index or nearest-point search.
- Coupling: Rotate by negative degrees, then apply signed axis scales and offsets in turns before tile lengths in metres. The normal offset remains in metres. Add the occurrence displacement only for modules. [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) uses the resulting scalar for three linear colour channels, roughness and relief.
- Numerical decisions: [Paired sine and cosine](../../src/internal/binary64/binary64Operations/writeSineCosine.ts) share one angle reduction. An unrotated sheet uses U and V directly. Preserve signed scales for mirrors. Explicit scalar endpoint branches retain the exact channel endpoints. There are no orientation predicates. A mapped coordinate or module shift outside the normal range keeps the rotated UVs and the shift in features, and [exactProceduralProjection](../../src/internal/procedural-material/exactProceduralProjection.ts) applies the scale, offset, tile and shift in dyadic units before one rounding.
- Approximation: Interpolation is defined by the authored endpoints. The CPU sampler does not fit a shader or approximate a displaced mesh. Shader rounding and octave filtering are outside this scalar result.

A rotated piece requires one paired evaluation against two separate reductions. At zero rotation the mapper also omits four rotation products and two additions per point. A coordinate-free module avoids L+9 integer products for an L-unit ID. The [Render control](../../../render/src/internal/material-textures/buildRenderMaterial.test.ts#L282) uses four UVs and a 30-degree mirror, but checks the scalar through the CPU reader.

`src/material/AutoMovieGeometryMaterial.test.ts#a sample of a turned, mirrored piece is the field at the place of its UV in every channel` maps 16 UVs of a face and a module by the matrix of a turn of minus 30 degrees, a mirror, a shift and the tile, takes the displacement from BigInt words and reads two fields without sharing. A turn the other way, a scale applied after the offset, a shift on a face or a channel between the wrong ends changes a record. `src/material/AutoMovieGeometryMaterial.test.ts#a place whose metres leave the range keeps its features` reads 0.625 through a place 0.625 × 2^1200 metres away. `src/material/AutoMovieGeometryMaterial.test.ts#a batch turns its sheet, folds its name and makes each stream once, and none that no probe reads` counts one preparation of the angle for each sample and none for a constant field. One preparation holds one paired evaluation in the source.

This answer covers the binary64 record. Agreement with the drawn shader needs a browser and is not claimed here. `.wiki/engine/ae30-g08-plan.md` states its experiment.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback supplies the sampling point at most once per read, and one scalar gives all five channels. A caller with several points of a piece uses [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts), which prepares the mapping once instead of once per point. Neither path stores a transform on the surface or anything else after the call, so an edit of the transform, tile, sheet, ID, seed, pattern, scale or an end colour and its undo sample afresh. No path builds geometry, so an edit of the appearance asks for none.

The source settles this answer. No case compares an undo of each input, and independent review and CI are still due.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralPiece

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The [public batch](../../src/material/AutoMovieGeometryMaterial.ts) reaches [sampleProceduralPiece](../../src/internal/procedural-material/sampleProceduralPiece.ts) through the [material](../../src/material/index.ts) and [package](../../src/index.ts#L6) barrels. It samples one admitted piece in input order. The [16-point module sequence](../../src/material/AutoMovieGeometryMaterial.test.ts#L677) makes scalar calls only.

`src/material/AutoMovieGeometryMaterial.test.ts#a batch gives each probe its own record in order, also for equal probes and an unread place` reads face, module and constant pieces with probes A, B, A, C and with one probe. It detects records out of order, a colour shared between two records and state that a second batch inherits. It has not run.

One piece and any list of places give one record for each place. Geometry owns this for the same reason as the single sample. The batch states the wider request, so one mapping and one set of stream keys can serve all places, which separate samples would prepare again. Faces and modules, any pattern and any number of places take the same path. No limit on the count and no material enters it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty list returns before any surface read. A first result reached without a coordinate cannot depend on any point, including through branch selection. Copy that record and its colour separately for later probes. No shape or mass calculations occur.
- Shape construction: [samplePoint](../../src/internal/procedural-material/samplePoint.ts) prepares a coordinate mapping. Neither face nor module mode reconstructs the mesh.
- Spatial queries: Only reached lattice nodes request a key. [readProceduralCellRank](../../src/internal/procedural-material/readProceduralCellRank.ts) keeps both distance ranks local to a point and uses separate writable words when a batch supplies the key. The sheet transform needs no hierarchy.
- Coupling: Coordinate-dependent points share one mapping, at most one paired angle evaluation and only for modules one ID offset. [proceduralNoise](../../src/internal/procedural-material/proceduralNoise.ts), [proceduralCells](../../src/internal/procedural-material/proceduralCells.ts) and random nodes in [evaluateProceduralPattern](../../src/internal/procedural-material/evaluateProceduralPattern.ts) consume the same fixed-seed stream provider. Previously each interior probe repeated the seed permutation.
- Numerical decisions: Use the unsigned layer word, including wrap, as the index at a fixed seed. Scalar and batch paths preserve the same transform order and [surfaceSample](../../src/internal/procedural-material/surfaceSample.ts) interpolation. No exact sign test or tolerance merges points.
- Approximation: Each requested position follows the declared law. An unread position can be changed without affecting a reached node. No fitted surface, grid interpolation or coordinate rounding is used to share work.

For P > 1 coordinate-dependent module probes and an L-unit ID, setup uses L+9 integer products against P(L+9) in separate calls. For R requested stream keys spanning U distinct words, the batch performs R lookups and 9U key products against 9R. Each point of a position-dependent field is mapped and evaluated once, equal points included, since no caller repeats a point and finding a repeat would cost every other point a lookup. Empty, face and coordinate-free requests pay zero module hashes. A coordinate-free batch evaluates one field against P scalar reads.

`src/material/AutoMovieGeometryMaterial.test.ts#a batch gives each probe its own record in order, also for equal probes and an unread place` requires the exact records of the scalar sampler, which another case compares with an independent mapping and field. `src/material/AutoMovieGeometryMaterial.test.ts#a batch turns its sheet, folds its name and makes each stream once, and none that no probe reads` allows L + 9 + N(9 + 56P) products and one preparation of the angle for P = 8 and 16 probes of N = 4 octaves. Scalar calls exceed both. An empty batch and a constant field need no product and no angle.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One batch owns one lazy mapper and up to U key triples. Their other dependencies belong to the fixed surface. A singleton uses a numeric seed with no stream map. Each new point has separate expression and rank state. The keys die before the caller receives the result and no writable colour is shared between output records. The next batch starts empty, so an edit of the mirror, tile, identifier, seed, scale or colour and its undo sample afresh and build no geometry.

Both pay from the second point on. The mapper saves one paired angle evaluation for each further point of a turned piece and L+9 integer products for one of a module. A held key replaces nine integer products, their additions and shifts and a new triple by one lookup of an integer. Results of single points are not stored, since no caller repeats a point.

The source settles this answer. The batch cases have not run, and independent review and CI are still due.

- satisfied: true
