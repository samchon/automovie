# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pcg3d` forwards three lattice coordinates to `src/internal/procedural-material/pcg3d.ts#pcg3d`, hashing them with PCG3D as unsigned 32-bit words while preserving the two's-complement bit pattern of negative integers. The deterministic hash is shared by procedural noise for every material input and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three unsigned hash words are computed from the three coordinates.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The PCG3D mixing sequence is held in one helper and reused through `proceduralHash`.
- Numerical decisions: Conversion to uint32 uses exact modular bit operations and multiplicative mixing with no tolerance.
- Approximation: No approximation is used; output is the exact specified hash.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call is a direct stateless delegation with no retained table or hidden cache; repeated equal inputs give identical words.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralCells` delegates to `src/internal/procedural-material/proceduralCells.ts#proceduralCells`, returning the two nearest feature distances from a seeded lattice stream over the containing cube and its 26 neighbours. It applies uniformly to any seed, layer and finite lattice coordinates and calculates no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the two nearest feature distances are produced.
- Shape construction: No shape is constructed; the lattice neighbourhood is searched.
- Spatial queries: The 27-cube neighbourhood is searched; the documented distance bound states when a result up to one lattice unit is global versus neighbourhood-only.
- Coupling: Feature placement and distance selection stay in one helper so both returned distances share the same hashes.
- Numerical decisions: Lattice hashing uses exact 32-bit word operations; distances use binary64 arithmetic on the visited offsets.
- Approximation: Results larger than one lattice unit describe the searched neighbourhood as documented; no hidden smoothing is applied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call is stateless and caches nothing; the caller's seed and random stream are read through the helper without retained preparation.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralFractal` delegates to `src/internal/procedural-material/proceduralFractal.ts#proceduralFractal`, summing seeded gradient-noise octaves at the stated lacunarity and gain and dividing by total amplitude to return a value in `[-1, 1]`. It serves every admitted fractal pattern and computes no shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the fractal noise sample is computed.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed beyond sampling gradient-noise lattice corners.
- Coupling: Octave frequency, amplitude and normalization are coupled in one loop using the shared gradient noise.
- Numerical decisions: Frequencies and amplitudes accumulate in binary64 with normalized division by the amplitude sum; coordinates are caller-preconditioned finite.
- Approximation: The result is the finite-octave sum as specified, with no error estimate claimed beyond the stated octave count.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function builds no persistent structure; it reuses the shared noise function directly per octave and retains no cache across calls.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralFrame` forwards a finite nonzero axis to `src/internal/procedural-material/proceduralFrame.ts#proceduralFrame`, returning unit along, across and normal vectors for directional materials. The fallback from sampling Z to sampling X when the cross product is short applies geometrically to every direction and requests no mass property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three orthonormal frame vectors are produced.
- Shape construction: The frame is built directly from normalized axis and cross products.
- Spatial queries: No spatial query is performed.
- Coupling: Normalization and the near-parallel fallback are coupled so the returned basis stays orthonormal.
- Numerical decisions: The documented `1e-6` threshold selects the fallback sampling axis; cross products are normalized by their computed length.
- Approximation: No coordinate approximation is introduced beyond the documented axis fallback for near-parallel input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The helper derives each frame from its argument in one call and retains no state or cache.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralHash` delegates to `src/internal/procedural-material/proceduralHash.ts#proceduralHash`, mixing seed, salt and three integer coordinates into three unsigned words with the coordinate bit patterns read as uint32. The same seed, salt and cell always reproduce the same words for every material consumer; no geometric quantity is computed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three hashed words are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Seed/salt and cell coordinates are mixed in one shared hash used by both noise and cell patterns.
- Numerical decisions: All mixing is exact 32-bit modular arithmetic with no tolerance.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call is stateless and reuses the shared hash helper with no cached table; equal arguments give equal output.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralNoise` delegates to `src/internal/procedural-material/proceduralNoise.ts#proceduralNoise`, blending seeded gradient-noise corners so lattice corners have value zero and clamping the result to `[-1, 1]`. It covers every seed, salt and finite lattice coordinate and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the gradient-noise value is computed.
- Shape construction: No shape is constructed; the eight corner gradients and interpolation weights form the noise piece.
- Spatial queries: No spatial query is performed beyond corner lookup around the coordinate.
- Coupling: Corner hashing and trilinear blending share the same corner offsets and fade function.
- Numerical decisions: Corner contributions are zero at lattice points and the final value is clamped to `[-1, 1]`.
- Approximation: The piece is the exact gradient-noise definition; clamping is the stated value rule.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call evaluates its eight corners directly with no retained cache or table beyond the shared hash.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralPattern` forwards the surface pattern, seed, scale and point to `src/internal/procedural-material/proceduralPattern.ts#proceduralPattern`, evaluating any admitted pattern node at sampling-space metres divided by scale and clamping to `[0, 1]`. It accepts every pattern kind and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar pattern value at the point is produced.
- Shape construction: No shape is constructed.
- Spatial queries: Pattern-specific lattice or radial lookups are delegated to each node evaluator.
- Coupling: Coordinate scaling by the surface scale and the final `[0, 1]` clamp are owned by one dispatcher for all patterns.
- Numerical decisions: Lattice coordinates and scale division use binary64; the clamp bounds the output independently of node arithmetic.
- Approximation: Pattern node arithmetic is evaluated as authored; no further approximation is added by the dispatcher.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call dispatches on the supplied pattern without retaining state; nested node evaluation is per point and no hidden cache is used.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`proceduralPieceOffset` forwards seed, occurrence id and positive feature scale to `src/internal/procedural-material/proceduralPieceOffset.ts#proceduralPieceOffset`, hashing the id's UTF-16 code units and scaling three word fractions by 64 feature widths. It handles any occurrence id and computes no geometric shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the three-dimensional sheet-space offset is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Id hashing and three-axis offset scaling are coupled in one helper so modules offset identically.
- Numerical decisions: Hash words map to exact fractions before multiplication by the feature scale; the precondition scale is positive.
- Approximation: No approximation beyond the stated 64-feature-width mapping is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call hashes the id per invocation and retains no table; equal seed, id and scale reproduce the same offset.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralPiece

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sampleProceduralPiece` delegates to `src/internal/procedural-material/sampleProceduralPiece.ts#sampleProceduralPiece`, sampling one admitted piece at the listed points in input order while sharing sheet transform, module offset and demanded lattice keys. It serves every piece surface and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-point procedural sample results in input order are produced.
- Shape construction: No shape is constructed; shared surface setup runs once when a pattern reads coordinates.
- Spatial queries: Lattice lookups share demanded keys across the points as described by the helper.
- Coupling: Sheet setup, occurrence offset and point sampling are coupled so every point in the call uses one piece frame.
- Numerical decisions: Sheet coordinates and offsets use binary64; a pattern reading no coordinates skips sheet setup exactly.
- Approximation: Sampling follows the admitted pattern nodes with no added approximation; an empty point list returns immediately.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call prepares shared sheet data once for all points in the same request and discards it afterward; no module-level or input cache is kept.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sampleProceduralSurface` forwards admitted surface sample props to `src/internal/procedural-material/sampleProceduralSurface.ts#sampleProceduralSurface`, interpolating colour and roughness endpoints and scaling relief by the pattern value for both object and piece samples. It supports both sample forms for every admitted surface and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the requested colour, roughness and relief sample is produced.
- Shape construction: No shape is constructed; object points or piece UV coordinates reach the pattern evaluator.
- Spatial queries: Pattern sampling uses the shared procedural pattern evaluator at the transformed point.
- Coupling: The `object` and `piece` branches share the same interpolation and relief scaling.
- Numerical decisions: Interpolation and scaling are binary64 operations over the clamped pattern value; no tolerance is applied.
- Approximation: The returned sample is the admitted pattern evaluation without extra smoothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function prepares only what its one sample needs and keeps no cache across calls; piece offsets are derived from the supplied stable occurrence identity.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`wearWeight` delegates to `src/internal/procedural-material/wearWeight.ts#wearWeight`, scaling wear noise by layer width and edge band and evaluating at a bind-pose object-space point. It covers all wear layer kinds and returns zero beyond an edge width as documented, computing no volume or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar wear-layer weight is produced.
- Shape construction: No shape is constructed; the layer's measure and point feed the noise evaluation.
- Spatial queries: Pattern noise is sampled at the supplied object point with the layer's width scale.
- Coupling: Layer kind, measure and band falloff are coupled in one evaluator so edge and facing layers share seed handling.
- Numerical decisions: The band fades to exactly zero at and beyond the width using the layer's measured distance or cosine.
- Approximation: The weight follows the layer's noise and falloff law without added approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call evaluates the layer directly at its point with no retained cache; the shared noise helpers own any internal hashing.

- satisfied: true
