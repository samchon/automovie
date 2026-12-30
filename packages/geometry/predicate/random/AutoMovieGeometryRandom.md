# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 2D multi-octave fractal gradient noise in `src/internal/gradient-noise/createFractalNoise2.ts` without caller-specific rules. Earlier checks verified repeatability, seed independence, `[-1, 1]` bounds over 10,000 samples, continuity across zero planes, aperiodicity, and `GRADIENT_NOISE_2_BOUND` / `octaves` / `roughness` refusals in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createFractalNoise2.ts`; prepares per-octave gradient noise readers and amplitude normalization once at setup so each `(x, y)` probe evaluates only the requested `octaves` with zero setup overhead.
- Shape construction: Reviewed and inapplicable; 2D scalar noise field.
- Spatial queries: Reviewed and inapplicable; lattice noise evaluation.
- Coupling: Reviewed and applied over `createGradientNoise2`.
- Numerical decisions: Reviewed and applied; enforces `GRADIENT_NOISE_2_BOUND = 2^25`, positive integer `octaves`, and `roughness in (0, 1)`, previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact octave summation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation calls; prepares per-octave seeds and weights once and reuses them across all `(x, y)` probes (`AutoMovieGeometryRandom.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 3D multi-octave fractal gradient noise in `src/internal/gradient-noise/createFractalNoise3.ts` without caller-specific rules. Earlier checks verified repeatability, `[-1, 1]` bounds over 10,000 samples, continuity across zero planes, aperiodicity, and `GRADIENT_NOISE_3_BOUND` / `octaves` / `roughness` refusals in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createFractalNoise3.ts`; prepares per-octave 3D noise readers and normalization once during creation so each `(x, y, z)` sample runs only the octave loop.
- Shape construction: Reviewed and inapplicable; 3D scalar noise field.
- Spatial queries: Reviewed and inapplicable; lattice noise evaluation.
- Coupling: Reviewed and applied over `createGradientNoise3`.
- Numerical decisions: Reviewed and applied; enforces `GRADIENT_NOISE_3_BOUND = 2^16`, positive integer `octaves`, and `roughness in (0, 1)`, previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact octave summation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation calls; reuses prepared octave readers across all 3D point probes (`AutoMovieGeometryRandom.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 2D gradient noise in `src/internal/gradient-noise/createGradientNoise2.ts` without caller-specific rules. Earlier checks verified repeatability, seed independence, `[-1, 1]` bounds, exact `0` at 1,000 integer lattice points, continuity, aperiodicity, and `GRADIENT_NOISE_2_BOUND` / `Infinity` / `MAX_VALUE` refusals in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createGradientNoise2.ts`; parses the 16-hex seed key once at setup and evaluates 4 lattice corners per `(x, y)` probe with quintic fade.
- Shape construction: Reviewed and inapplicable; 2D lattice noise.
- Spatial queries: Reviewed and inapplicable; constant 4-corner lookup.
- Coupling: Reviewed and applied via integer lattice hashing and bilinear interpolation.
- Numerical decisions: Reviewed and applied; enforces `GRADIENT_NOISE_2_BOUND = 2^25` so integer lattice flooring stays exact, previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact gradient noise definition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation calls; parses key words once and reuses them across all `(x, y)` probes (`AutoMovieGeometryRandom.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 3D gradient noise in `src/internal/gradient-noise/createGradientNoise3.ts` without caller-specific rules. Earlier checks verified repeatability, seed independence, `[-1, 1]` bounds, exact `0` at 1,000 integer lattice points, continuity, aperiodicity, and `GRADIENT_NOISE_3_BOUND` / `Infinity` / `MAX_VALUE` refusals in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createGradientNoise3.ts`; parses the 16-hex seed once at setup and evaluates 8 lattice corners per `(x, y, z)` probe with quintic fade.
- Shape construction: Reviewed and inapplicable; 3D lattice noise.
- Spatial queries: Reviewed and inapplicable; constant 8-corner lookup.
- Coupling: Reviewed and applied via integer lattice hashing and trilinear interpolation.
- Numerical decisions: Reviewed and applied; enforces `GRADIENT_NOISE_3_BOUND = 2^16` so integer lattice flooring stays exact, previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact gradient noise definition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation calls; reuses parsed seed words across all 3D probes (`AutoMovieGeometryRandom.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createRandom

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns counter-based deterministic random streams (`IAutoMovieRandom`, backed by Philox4x32-10 and FNV-1a child derivation) in `src/internal/counter-random/createRandom.ts` without caller-specific rules. Earlier checks verified order-free forward/reverse seekability up to `2^40`, `[0, 1)` unit interval, and independent repeatable child streams in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `createRandom.ts`; parses the 16-hex lowercase seed into two 32-bit key words once at creation so `block`, `uint32`, and `float` run in `O(1)` time without advancing sequential state.
- Shape construction: Reviewed and inapplicable; counter-based PRNG.
- Spatial queries: Reviewed and inapplicable; constant-time counter hash.
- Coupling: Reviewed and applied via `philox4x32` and `deriveSeed`.
- Numerical decisions: Reviewed and applied; constructs 53-bit floats in `[0, 1)` from two 32-bit words and supports indices up to `2^40`, previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact counter-based bijection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across creation and index queries (pure function of `(seed, index)` with zero mutable cursor, `AutoMovieGeometryRandom.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns domain-separated 64-bit seed derivation (`FNV-1a` over UTF-8 bytes separated by `0xff`) in `src/internal/counter-random/deriveSeed.ts` without caller-specific rules. Earlier checks passed against independent 64-bit FNV-1a reference digests across boundary splits (`"ab"+"c"` vs `"a"+"bc"`), 262,144-byte fields, supplementary pairs across chunk edges, lone surrogates, and empty fields in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `deriveSeed.ts`; streams UTF-8 bytes of `filmSeed` and each `id` with `0xff` delimiters directly through 64-bit FNV-1a in linear time.
- Shape construction: Reviewed and inapplicable; domain hashing.
- Spatial queries: Reviewed and inapplicable; byte stream hash.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; outputs 16 lowercase hex digits matching independent FNV-1a reference digests across multi-chunk and lone-surrogate inputs (`AutoMovieGeometryRandom.test.ts`).
- Approximation: Reviewed and inapplicable; exact 64-bit FNV-1a hash.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryRandom.test.ts`). Direct streaming hash builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.deriveNumericSeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deriving an exact 52-bit integer draw seed (`parseInt(deriveSeed(String(seed), ...ids).slice(0, 13), 16)`) in `src/random/AutoMovieGeometryRandom.ts` without caller-specific rules. Earlier checks verified safe-integer `< 2^52` bounds, domain-separator distinctness, and exact 13-hex-digit parity with `deriveSeed` in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryRandom.ts`; delegates directly to `deriveSeed` and extracts the leading 52 bits (`13` hex nibbles) without duplicating hashing logic.
- Shape construction: Reviewed and inapplicable; integer seed derivation.
- Spatial queries: Reviewed and inapplicable; hash wrapper.
- Coupling: Reviewed and applied over `deriveSeed`.
- Numerical decisions: Reviewed and applied; 13 hex digits fit strictly inside IEEE-754 safe integers (`< 2^52`), previously verified in `AutoMovieGeometryRandom.test.ts`.
- Approximation: Reviewed and inapplicable; exact bit truncation of `deriveSeed`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryRandom.test.ts`). Direct wrapper builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.hashFnv1a64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns 64-bit FNV-1a hashing over any byte iterable in `src/internal/counter-random/hashFnv1a64.ts` without caller-specific rules. Earlier checks passed against FNV-1a reference hashes for `""`, `"a"`, `"foobar"`, and low-8-bit masking (`[0x161]`) in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `hashFnv1a64.ts`; hashes bytes in one streaming pass with `O(1)` space without copying the iterable into a buffer.
- Shape construction: Reviewed and inapplicable; byte hash.
- Spatial queries: Reviewed and inapplicable; sequential hash.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; masks each byte to 8 bits and matches independent FNV-1a 64-bit reference vectors (`AutoMovieGeometryRandom.test.ts`).
- Approximation: Reviewed and inapplicable; exact 64-bit FNV-1a specification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryRandom.test.ts`). Direct streaming hash builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.philox4x32

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the 10-round Philox4x32 counter-based block cipher (`Salmon et al. 2011`) in `src/internal/counter-random/philox4x32.ts` without caller-specific rules. Earlier checks passed against published Random123 zero, all-ones, and pi test vectors in `src/random/AutoMovieGeometryRandom.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `philox4x32.ts`; executes exactly 10 fixed Philox4x32 rounds in registers and returns 4 unsigned 32-bit words directly.
- Shape construction: Reviewed and inapplicable; integer block cipher.
- Spatial queries: Reviewed and inapplicable; constant-time cipher.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; matches all three published Random123 reference vectors bitwise (`AutoMovieGeometryRandom.test.ts`).
- Approximation: Reviewed and inapplicable; exact Philox4x32-10 specification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure function of `(counter, key)` (`AutoMovieGeometryRandom.test.ts`). Direct constant-time cipher builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
