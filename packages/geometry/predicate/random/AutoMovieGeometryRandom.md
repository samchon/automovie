# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createFractalNoise2` delegates to `src/internal/gradient-noise/createFractalNoise2.ts#createFractalNoise2`, binding a seeded two-dimensional fractal noise function from a sixteen-hex-digit seed, octave count and roughness. It serves every admitted fractal input and computes no geometric or physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic noise function over two coordinates is prepared.
- Shape construction: No shape is constructed; octave parameters are captured once.
- Spatial queries: Each noise evaluation samples the prepared two-dimensional gradient noise at scaled lattice coordinates.
- Coupling: Seed validation and octave accumulation are coupled in the returned closure so every coordinate uses the same stream.
- Numerical decisions: Octave frequency and amplitude follow the stated recurrence; the caller supplies octaves as a positive integer and roughness in `(0, 1)`.
- Approximation: The returned value is the finite-octave sum as defined by the noise contract, with no extra fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned function retains its derived gradient noise and octave plan and is reused across calls; creation caches nothing globally, and each invocation with equal seed and parameters produces equivalent noise.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createFractalNoise3` delegates to `src/internal/gradient-noise/createFractalNoise3.ts#createFractalNoise3`, binding seeded three-dimensional fractal noise from a sixteen-hex-digit seed, positive integer octaves and roughness in `(0, 1)`. It handles every coordinate triple uniformly and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic three-dimensional fractal noise function is prepared.
- Shape construction: No shape is constructed; octave plan is fixed once.
- Spatial queries: Each evaluation samples the prepared three-dimensional gradient noise at octave-scaled coordinates.
- Coupling: Octave scaling and amplitude accumulation share one loop and seed so outputs are deterministic.
- Numerical decisions: Frequencies and amplitudes recur by the stated gain rule; evaluation uses binary64 arithmetic.
- Approximation: The result is the authored finite-octave noise, with no extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned evaluator reuses its prepared plan across coordinates and keeps no global cache; repeated creation with equal arguments yields equivalent functions.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createGradientNoise2` delegates to `src/internal/gradient-noise/createGradientNoise2.ts#createGradientNoise2`, preparing seeded two-dimensional gradient noise from a sixteen-hex-digit seed. It is the shared base sampler for fractal noise and material sampling and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic two-dimensional noise function is prepared.
- Shape construction: No shape is constructed.
- Spatial queries: Each evaluation samples the seeded gradient corners around the two coordinates.
- Coupling: Seed hashing and corner gradient selection are coupled in one returned evaluator.
- Numerical decisions: Seed parsing is exact hexadecimal word decoding; interpolation uses binary64 arithmetic.
- Approximation: The evaluated gradient noise follows the shared noise law without extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator captures its prepared seed words once per creation and reuses them for all probes; no global cache is consulted or mutated.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createGradientNoise3` delegates to `src/internal/gradient-noise/createGradientNoise3.ts#createGradientNoise3`, preparing seeded three-dimensional gradient noise from a sixteen-hex-digit seed. It is shared by three-dimensional fractal noise and computes no mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic three-dimensional noise evaluator is prepared.
- Shape construction: No shape is constructed.
- Spatial queries: Evaluation reads the eight gradient corners around each coordinate triple.
- Coupling: Seed words and corner hashing are captured once for every probe of the evaluator.
- Numerical decisions: Exact hexadecimal seed parsing precedes binary64 gradient blending.
- Approximation: The evaluator solves the shared gradient-noise definition without extra approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The created evaluator retains only its seed-derived parameters and reuses them across calls with no hidden global cache.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createRandom

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createRandom` delegates to `src/internal/counter-random/createRandom.ts#createRandom`, creating a deterministic counter stream from sixteen hexadecimal seed digits supporting indexed block, word and float reads plus child derivation. It implements the `IAutoMovieRandom` contract for any index and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the deterministic random stream reader derived from the seed is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; reads address counter indices directly.
- Coupling: Counter index and key are coupled to the Philox block output so arbitrary-order reads agree with sequential ones.
- Numerical decisions: Bits are produced by the exact integer Philox permutation; float conversion uses the documented two-word fraction in `[0, 1)`.
- Approximation: No approximation beyond the defined finite-word stream mapping is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The stream stores its normalized seed once per instance and derives child streams from that text and ordered ids; no module-level cache is shared across created streams.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveNumericSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`deriveNumericSeed` delegates to `src/internal/counter-random/deriveNumericSeed.ts#deriveNumericSeed`, hashing the numeric seed and ordered ids to keep the first thirteen hexadecimal digits as an exact 52-bit draw seed. It applies to every ordered id list and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the derived numeric seed is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Hashing, field separators and truncation are coupled through the same derivation helper.
- Numerical decisions: The result is parsed from exact hexadecimal digits and preserved as an exactly representable 52-bit integer.
- Approximation: No approximation is used; the bit truncation is the defined seed layout.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Derivation allocates only transient hashing state per call and keeps no cache; repeated equal inputs yield the same seed.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`deriveSeed` delegates to `src/internal/counter-random/deriveSeed.ts#deriveSeed`, hashing UTF-8 bytes of the film seed and ordered ids with FNV-1a and a `0xff` separator per field to return sixteen hexadecimal digits. It serves all stable-id derivations and computes no geometric property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the derived seed text is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: UTF-8 encoding and FNV-1a accumulation share one helper so seeds agree across hosts.
- Numerical decisions: FNV-1a uses exact 64-bit integer arithmetic with a separator after every field, including empty ones.
- Approximation: No approximation is used; output is exact lowercase hexadecimal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps no state between derivations and reuses the shared encoding and hash helpers; equal ordered inputs reproduce equal seeds.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.hashFnv1a64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`hashFnv1a64` delegates to `src/internal/counter-random/hashFnv1a64.ts#hashFnv1a64`, reading the low eight bits of each iterable value after integer conversion and returning sixteen lowercase hexadecimal digits. It accepts any byte iterable and computes no mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the FNV-1a 64-bit hash text is produced.
- Shape construction: No shape is constructed; each byte is folded into the state once.
- Spatial queries: No spatial query is performed.
- Coupling: Byte conversion and hash accumulation are owned by one helper.
- Numerical decisions: Low-byte conversion and 64-bit FNV-1a primes are exact integer operations; the offset basis seeds an empty iterable.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call starts from the offset basis and keeps no cache; it reads the supplied iterable once.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.philox4x32

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`philox4x32` delegates to `src/internal/counter-random/philox4x32.ts#philox4x32`, producing one Philox4x32-10 block from a four-word counter and two-word key with inputs converted to unsigned 32-bit integers. It is the single counter-random block owner and computes no geometric property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the four output words are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Counter and key word ordering drives the ten-round permutation in one routine shared by all streams.
- Numerical decisions: All rounds use exact unsigned 32-bit multiplication and XOR in the Philox4x32-10 specification.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is a pure per-call block computation with no retained state or hidden cache; equal counter and key give equal words.

- satisfied: true
