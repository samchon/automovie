# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pcg3d`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pcg3d` (src/material/AutoMovieGeometryMaterial.ts:29) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pcg3d`, `pcg3d`) was read in full. Method: Jarzynski and Olano's PCG3D 32-bit integer hash (`src/internal/procedural-material/pcg3d.ts`, citing JCGT 2020) using its published LCG constants `1664525` and `1013904223` and 16-bit xorshift.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across positive, negative two's-complement, origin, and neighbouring 3D integer triples.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralCells`, `proceduralHash`, `pcg3d`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralCells` (src/material/AutoMovieGeometryMaterial.ts:46) is decided solely by the seed, layer, 3D coordinates and stated hash constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralCells`, `proceduralHash`, `pcg3d`, `hypotBinary64`) was read in full. Method: 3D Worley cellular feature distances `(F1, F2)` over the 3x3x3 cell neighbourhood (`src/internal/procedural-material/proceduralCells.ts`, citing Worley 1996) using keyed PCG3D hashing (Jarzynski & Olano 2020; LCG `1664525`, `1013904223`, golden-ratio salt `0x9e3779b9`), `4294967296 = 2^32` normalization to `[0, 1)`, and scaled IEEE-754 `hypotBinary64`. No tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across lattice feature points and uncrowded midpoints over multiple cells and scales.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralFractal`, `proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralFractal` (src/material/AutoMovieGeometryMaterial.ts:64) is decided solely by the seed, fractal parameters, 3D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralFractal`, `proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Method: amplitude-normalized multi-octave fractional Brownian motion over 3D improved Perlin gradient noise (`src/internal/procedural-material/proceduralNoise.ts`, citing Perlin 2002, quintic fade `6t^5 - 15t^4 + 10t^3` and 12-edge cube gradient selector `h & 15`, `8`, `4`, `12`, `14`) with PCG3D lattice hashing (Jarzynski & Olano 2020) and golden-ratio salt `0x9e3779b9`. No tolerance is used; octave count is caller-supplied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across 2000 3D points verifying boundedness in `[-1, 1]`.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralFrame` (src/material/AutoMovieGeometryMaterial.ts:85) is decided solely by the supplied axis vector and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Method: right-handed orthonormal basis completion from a unit axis via cross product with canonical `+Z` (falling back to `+X` when `|along x +Z| <= weldDistance(1)`). Constants: `1e-12` (`weldDistance`, citing Manifold `kMinRelativePrecision`) and binary64 exponent scaling constants in `hypotBinary64`. No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across unrelated axes (`+X`, `+Z`, `-5Z`, and oblique `(3, -4, 12)`), checking unit lengths and mutual orthogonality.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralHash` (src/material/AutoMovieGeometryMaterial.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. Method: keyed PCG3D lattice hashing (`src/internal/procedural-material/proceduralHash.ts`, citing Jarzynski and Olano 2020) using Knuth's 32-bit golden-ratio salt `0x9e3779b9 = floor(2^32 / phi)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across positive, negative, and re-seeded 3D lattice coordinates.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralNoise` (src/material/AutoMovieGeometryMaterial.ts:113) is decided solely by the seed, salt, 3D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Method: 3D improved Perlin gradient noise (`src/internal/procedural-material/proceduralNoise.ts`, citing Perlin 2002) with quintic fade `6t^5 - 15t^4 + 10t^3` (`fadeGradientNoise`), 12-edge cube gradient selector (`h & 15`, `8`, `4`, `12`, `14`), PCG3D lattice hashing (Jarzynski & Olano 2020) and golden-ratio salt `0x9e3779b9`. Output is clamped to `[-1, 1]`; no tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts checking continuity across lattice cell faces and lattice corner zeros.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralPattern`, `evaluateProceduralPattern`, `clampUnitInterval`, `proceduralFractal`, `proceduralNoise`, `proceduralCells`, `proceduralHash`, `pcg3d`, `fadeGradientNoise`, `lerp`, `hypotBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralPattern` (src/material/AutoMovieGeometryMaterial.ts:129) is decided solely by the pattern AST, seed, scale, 3D point and stated mathematical constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralPattern`, `evaluateProceduralPattern`, `clampUnitInterval`, `proceduralFractal`, `proceduralNoise`, `proceduralCells`, `proceduralHash`, `pcg3d`, `fadeGradientNoise`, `lerp`, `hypotBinary64`, `sinBinary64`) was read in full. Method: recursive pattern-node evaluator dividing coordinates by `surface.scale` and clamping to `[0, 1]` over algebraic nodes (`constant`, `coordinate`, `sum`, `product`, `minimum`, `maximum`, `length` via scaled `hypotBinary64`, `floor`, `sine` via `sinBinary64`, piecewise-linear `ramp`), 3D Perlin gradient noise/fBm (Perlin 2002), 3D Worley cellular distances (Worley 1996) and PCG3D lattice hashing (Jarzynski & Olano 2020; `4294967296 = 2^32`, golden-ratio salt `0x9e3779b9`). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across arithmetic, length, trigonometric, ramp, constant-clamping, and lattice random pattern nodes.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralPieceOffset`, `hashFnv1a32`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralPieceOffset` (src/material/AutoMovieGeometryMaterial.ts:143) is decided solely by the seed, occurrence id, scale and stated hash constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralPieceOffset`, `hashFnv1a32`, `pcg3d`) was read in full. Method: 32-bit FNV-1a id folding (`0x811c9dc5`, `0x01000193`) mixed with PCG3D (Jarzynski & Olano 2020; LCG `1664525`, `1013904223`, fixed domain tag `48`) normalized by `4294967296 = 2^32` over `SPREAD = 64` features (documented as preserving `2^-18` feature resolution in float32). No tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across distinct occurrence ids verifying determinism and separation.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleProceduralSurface`, `samplePoint`, `proceduralPieceOffset`, `proceduralPattern`, `evaluateProceduralPattern`, `cosBinary64`, `sinBinary64`, `hypotBinary64`, `hashFnv1a32`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sampleProceduralSurface` (src/material/AutoMovieGeometryMaterial.ts:186) is decided solely by the surface record, sampling mode (`object` or `piece`), coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleProceduralSurface`, `samplePoint`, `proceduralPieceOffset`, `proceduralPattern`, `evaluateProceduralPattern`, `cosBinary64`, `sinBinary64`, `hypotBinary64`, `hashFnv1a32`, `pcg3d`) was read in full. Method: affine 2D UV rotation/scaling/tiling (`-rotationDeg * pi / 180` via Payne-Hanek/Sun `fdlibm` `cosBinary64`/`sinBinary64`) plus deterministic FNV-1a/PCG3D module-piece offset (`SPREAD = 64`, `4294967296 = 2^32`, domain tag `48`), evaluated through `proceduralPattern` (Perlin 2002, Worley 1996, Jarzynski & Olano 2020) and linearly interpolated across colour, roughness and relief endpoints. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across five pattern kinds, multiple scales, seeds, and 4096 3D points.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`wearWeight`, `WEAR_NOISE`, `smoothstep`, `proceduralFractal`, `proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `wearWeight` (src/material/AutoMovieGeometryMaterial.ts:165) is decided solely by the wear layer parameters, geometric measure, seed and 3D point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`wearWeight`, `WEAR_NOISE`, `smoothstep`, `proceduralFractal`, `proceduralNoise`, `fadeGradientNoise`, `lerp`, `pcg3d`) was read in full. Method: cubic Hermite `smoothstep` (`u^2 (3 - 2u)`) thresholding of geometric measure modulated by normalized `[0, 1]` fractal Perlin noise (`0.5 + 0.5 * fBm`, default `WEAR_NOISE`: 4 octaves, lacunarity 2, gain 0.5; Perlin 2002 + PCG3D Jarzynski & Olano 2020). No tolerance or iteration limit beyond the octave count is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts on convex edge wear both beyond `width` (zero weight) and at `0` distance (bounded in `[0, 1]`).

- satisfied: true
