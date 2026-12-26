# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise2

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createFractalNoise2`, `createFractalNoise2Slope`, `createGradientNoise2Slope`, `admitNoiseOctaves`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `powBinary64`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createFractalNoise2` (src/random/AutoMovieGeometryRandom.ts:35) is decided solely by the hex seed, octave count, roughness, 2D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createFractalNoise2`, `createFractalNoise2Slope`, `createGradientNoise2Slope`, `admitNoiseOctaves`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `powBinary64`, `cosBinary64`, `sinBinary64`) was read in full. Method: amplitude-normalized multi-octave fractional Brownian motion over 2D Perlin gradient noise (Perlin 2002; quintic fade `6t^5 - 15t^4 + 10t^3` and Quilez gradient-noise derivative formula) with Philox4x32-10 corner streams (Salmon et al. SC11 2011; `4294967296 = 2^32`, `GRADIENT_NOISE_2_BOUND` derived from `2^53` counter capacity) and Sun `fdlibm` `cosBinary64`/`sinBinary64`/`powBinary64`. Refuses non-safe-integer or `< 1` `octaves`, non-finite or out-of-`(0, 1)` `roughness`, and non-finite or out-of-bound coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across 10,000 random 2D points, negative/zero planes, multiple seeds, aperiodicity shifts, and refusals on out-of-bound coordinates, non-positive octaves and out-of-range roughness.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise3

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createFractalNoise3`, `createGradientNoise3`, `admitNoiseOctaves`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `powBinary64`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createFractalNoise3` (src/random/AutoMovieGeometryRandom.ts:51) is decided solely by the hex seed, octave count, roughness, 3D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createFractalNoise3`, `createGradientNoise3`, `admitNoiseOctaves`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `powBinary64`, `cosBinary64`, `sinBinary64`) was read in full. Method: amplitude-normalized multi-octave fractional Brownian motion over 3D Perlin gradient noise (Perlin 2002; quintic fade `6t^5 - 15t^4 + 10t^3`, uniform spherical corner gradients scaled by `2 / sqrt(3)`) with Philox4x32-10 corner streams (Salmon et al. SC11 2011; `4294967296 = 2^32`, `GRADIENT_NOISE_3_BOUND` derived from `2^53` counter capacity) and Sun `fdlibm` `cosBinary64`/`sinBinary64`/`powBinary64`. Refuses non-safe-integer or `< 1` `octaves`, non-finite or out-of-`(0, 1)` `roughness`, and non-finite or out-of-bound coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across 10,000 random 3D points, negative/zero planes, multiple seeds, aperiodicity shifts, and refusals on out-of-bound coordinates, non-positive octaves and out-of-range roughness.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise2

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createGradientNoise2`, `createGradientNoise2Slope`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createGradientNoise2` (src/random/AutoMovieGeometryRandom.ts:65) is decided solely by the hex seed, 2D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createGradientNoise2`, `createGradientNoise2Slope`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `cosBinary64`, `sinBinary64`) was read in full. Method: 2D improved Perlin gradient noise (Perlin 2002; quintic fade `6t^5 - 15t^4 + 10t^3` and `sqrt(2)` unit-square normalization) with Philox4x32-10 corner angles (Salmon et al. SC11 2011; `4294967296 = 2^32`, `GRADIENT_NOISE_2_BOUND` within `2^53` counter capacity) and Sun `fdlibm` `cosBinary64`/`sinBinary64`. Refuses non-finite or out-of-bound coordinates; no unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across 10,000 random 2D points, lattice zeros, continuity across zero planes, seed separation, aperiodicity, and refusals on `Infinity` and coordinates beyond `GRADIENT_NOISE_2_BOUND`.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise3

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createGradientNoise3`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createGradientNoise3` (src/random/AutoMovieGeometryRandom.ts:77) is decided solely by the hex seed, 3D coordinates and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createGradientNoise3`, `admitNoiseCoordinate`, `fadeGradientNoise`, `createRandom`, `deriveSeed`, `hashFnv1a64`, `philox4x32`, `cosBinary64`, `sinBinary64`) was read in full. Method: 3D improved Perlin gradient noise (Perlin 2002; quintic fade `6t^5 - 15t^4 + 10t^3`, uniform spherical gradients scaled by `2 / sqrt(3)`) with Philox4x32-10 corner streams (Salmon et al. SC11 2011; `4294967296 = 2^32`, `GRADIENT_NOISE_3_BOUND` within `2^53` counter capacity) and Sun `fdlibm` `cosBinary64`/`sinBinary64`. Refuses non-finite or out-of-bound coordinates; no unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across 10,000 random 3D points, lattice zeros, continuity across zero planes, seed separation, aperiodicity, and refusals on `-Infinity` and coordinates beyond `GRADIENT_NOISE_3_BOUND`.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createRandom

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createRandom`, `deriveSeed`, `hashFnv1a64`, `seedBytes`, `philox4x32`, `multiplyUint32`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createRandom` (src/random/AutoMovieGeometryRandom.ts:91) is decided solely by the hex seed, stream IDs, counter index and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createRandom`, `deriveSeed`, `hashFnv1a64`, `seedBytes`, `philox4x32`, `multiplyUint32`) was read in full. Method: counter-based PRNG backed by Philox4x32-10 (`src/internal/counter-random/philox4x32.ts`, citing Salmon et al. SC11 2011) and 64-bit FNV-1a child seed derivation (`hashFnv1a64`, citing IETF draft-eastlake-fnv). Constants: `8`, `16` split the 16-hex-digit 64-bit seed into two uint32 keys; `0x100000000 = 2^32` splits the safe-integer counter; `5`, `6`, `67108864 = 2^26`, `9007199254740992 = 2^53` assemble 53 uniform mantissa bits in `[0, 1)`. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across arbitrary forward/reversed indices up to `2^40`, `[0, 1)` range, uniqueness, and deterministic distinct keyed child streams.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveNumericSeed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`deriveNumericSeed`, `deriveSeed`, `hashFnv1a64`, `seedBytes`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `deriveNumericSeed` (src/random/AutoMovieGeometryRandom.ts:107) is decided solely by the numeric seed, ordered IDs and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`deriveNumericSeed`, `deriveSeed`, `hashFnv1a64`, `seedBytes`) was read in full. Method: 64-bit FNV-1a seed derivation (`hashFnv1a64`, citing IETF draft-eastlake-fnv) over `0xff`-delimited UTF-8 fields (`seedBytes`), taking the leading `13` base-`16` digits (`52` bits) as an exact safe integer. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across negative, zero, large safe-integer seeds and separated multi-ID boundaries, checking exact 52-bit integer bounds and agreement with `deriveSeed`.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveSeed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`deriveSeed`, `hashFnv1a64`, `seedBytes`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `deriveSeed` (src/random/AutoMovieGeometryRandom.ts:102) is decided solely by the film seed, ordered IDs and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`deriveSeed`, `hashFnv1a64`, `seedBytes`) was read in full. Method: 64-bit FNV-1a (`hashFnv1a64`, citing IETF draft-eastlake-fnv; offset basis `0xcbf29ce484222325`, prime `0x100000001b3`) over chunked (`4096` UTF-16 code units, preserving surrogate pairs `0xd800..0xdbff`) UTF-8 fields terminated by `0xff`. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts across empty fields, ID boundary splits, 262,144-char strings, cross-chunk supplementary pairs, lone surrogates and non-ASCII UTF-8 text against independent FNV-1a reference digests.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.hashFnv1a64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hashFnv1a64`, `hashFnv1a64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `hashFnv1a64` (src/random/AutoMovieGeometryRandom.ts:118) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hashFnv1a64`, `hashFnv1a64`) was read in full. Method: 64-bit FNV-1a (`src/internal/counter-random/hashFnv1a64.ts`, citing Fowler, Noll and Vo IETF draft-eastlake-fnv) with its standard 64-bit offset basis `0xcbf29ce484222325` and prime `0x100000001b3`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts against published FNV-1a 64 reference vectors (`""`, `"a"`, `"foobar"`) and low-8-bit masking (`0x161` == `0x61`); the function is total over byte iterables.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.philox4x32

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`philox4x32`, `multiplyUint32`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `philox4x32` (src/random/AutoMovieGeometryRandom.ts:129) is decided solely by the 4 counter words, 2 key words and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`philox4x32`, `multiplyUint32`) was read in full. Method: 10-round Philox4x32 counter-based bijection (`src/internal/counter-random/philox4x32.ts`, citing Salmon et al. SC11 2011) with published Weyl key bumps (`0x9e3779b9`, `0xbb67ae85`), multipliers (`0xd2511f53`, `0xcd9e8d57`) and exact 16-bit-limb 32x32->64 unsigned product (`multiplyUint32`, mask `0xffff`, shift `16`). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometryRandom.test.ts against the three published Salmon et al. SC11 Philox4x32-10 test vectors (zero, all-ones and pi); the bijection is total over 32-bit word tuples.

- satisfied: true
