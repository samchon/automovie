# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 2D multi-octave fractal gradient noise in `src/internal/gradient-noise/createFractalNoise2.ts` without caller-specific rules.

The inputs are a seed, the number of octaves and their roughness, and then any points of a plane. The result is one value from -1 to 1 at each point, the same on every machine. Seeded draws are Geometry's work, and the field has no unit and no subject. Terrain needs the slope as well, so `src/internal/graded-ground/prepareGroundRelief.ts` reads `createFractalNoise2Slope.ts`. This reader gives the same values without computing that slope.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The reader returns the value and computes no slope. `prepareNoiseOctaves.ts` prepares one reader per octave and the sum of the amplitudes, so a point costs only its octaves.
- Shape construction: Inapplicable to a noise field.
- Spatial queries: Inapplicable. Each octave finds its lattice cell by rounding down.
- Coupling: The octaves add in closed form.
- Numerical decisions: `octaves` must be a positive integer and `roughness` must lie between zero and one. A coordinate whose finest lattice index would pass `2^25` is refused. Frequencies are powers of two, so scaling a coordinate rounds nothing.
- Approximation: The noise is defined by this sum. It adds the octaves in the same order as `createFractalNoise2Slope`, over octave values from the same operations, so both give the same bits. The last step limits the value to `[-1, 1]`.

The public cases have not run on this revision, and no case compares the two readers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each created reader prepares its octave seeds and the sum of the amplitudes once. Each octave keeps the four gradients of the lattice cell that it read last and draws them again only when the cell changes. The gradients follow from the seed and the cell alone, so the order of the points changes no value. Two readers share nothing.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createFractalNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 3D multi-octave fractal gradient noise in `src/internal/gradient-noise/createFractalNoise3.ts` without caller-specific rules.

The inputs are a seed, the number of octaves and their roughness, and then any points in space. The result is one value from -1 to 1 at each point. A field through space needs no flat map of a surface, so it has no seams there. It takes its octaves from the same preparation as the field over a plane, and nothing in it names a material or a scale.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The reader returns one value. `prepareNoiseOctaves.ts` prepares one reader per octave and the sum of the amplitudes, so a point costs only its octaves.
- Shape construction: Inapplicable to a noise field.
- Spatial queries: Inapplicable. Each octave finds its lattice cell by rounding down.
- Coupling: The octaves add in closed form.
- Numerical decisions: `octaves` must be a positive integer and `roughness` must lie between zero and one. A coordinate whose finest lattice index would pass `2^16` is refused. Frequencies are powers of two, so scaling a coordinate rounds nothing.
- Approximation: The noise is defined by this sum. The last step limits the value to `[-1, 1]`.

The public cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each created reader prepares its octave seeds and the sum of the amplitudes once. Each octave keeps the eight gradients of the lattice cell that it read last and draws them again only when the cell changes. The gradients follow from the seed and the cell alone, so the order of the points changes no value. Two readers share nothing.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise2

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 2D gradient noise in `src/internal/gradient-noise/createGradientNoise2.ts` without caller-specific rules.

The input is a seed, and then any points of a plane. The result is one smooth value from -1 to 1 at each point, with one scale of detail. `createFractalNoise2.ts` adds such fields for its octaves. `packages/human/src/internal/skin-appearance/furrowHumanLips.ts` reads value noise, which is another function with other values at the same seed, so the two repeat nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The reader blends the four corners of one cell with the quintic fade of Perlin 2002 and computes no slope.
- Shape construction: Inapplicable to a noise field.
- Spatial queries: Inapplicable. Rounding down gives the cell.
- Coupling: The blend is a closed form.
- Numerical decisions: A coordinate beyond `2^25` is refused. The counter of a corner is then a whole number below `2^53`, so no two corners share one. At a lattice point both offsets are zero, and the value is exactly zero.
- Approximation: The noise is defined by this blend. It takes the corners in the same order as `createGradientNoise2Slope`, so both give the same bits. The last step limits the value to `[-1, 1]`.

The public cases have not run on this revision, and no case compares the two readers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareNoiseCorners2.ts` prepares the seed once for a reader. It keeps the four gradients of the lattice cell read last and draws four new ones only when the cell changes. The gradients follow from the seed and the cell alone, so the order of the points changes no value. The slope reader uses the same preparation.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createGradientNoise3

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic seeded 3D gradient noise in `src/internal/gradient-noise/createGradientNoise3.ts` without caller-specific rules.

The input is a seed, and then any points in space. The result is one smooth value from -1 to 1 at each point, with one scale of detail. `createFractalNoise3.ts` adds such fields for its octaves. `packages/human/src/internal/skin-appearance/mottleHumanSkin.ts` blends layers of value noise, which is another function with other values at the same seed, so the two repeat nothing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The reader blends the eight corners of one cell with the quintic fade of Perlin 2002 and returns one value.
- Shape construction: Inapplicable to a noise field.
- Spatial queries: Inapplicable. Rounding down gives the cell.
- Coupling: The blend is a closed form.
- Numerical decisions: A coordinate beyond `2^16` is refused. The counter of a corner is then a whole number of at most about `2.25e15`, below `2^53`, so no two corners share one. The gradients are uniform on the unit sphere. At a lattice point all offsets are zero, and the value is exactly zero.
- Approximation: The noise is defined by this blend. The last step limits the value to `[-1, 1]`.

The public cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each created reader prepares its seed once. It keeps the eight gradients of the lattice cell read last and draws eight new ones only when the cell changes. The gradients follow from the seed and the cell alone, so the order of the points changes no value. Two readers share nothing.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.createRandom

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns counter-based deterministic random streams (`IAutoMovieRandom`, backed by Philox4x32-10 and FNV-1a child derivation) in `src/internal/counter-random/createRandom.ts` without caller-specific rules. Film draws flames and noise with it in `packages/film/src/internal/lighting/prepareFlameSurface.ts` and `sound-rendering/noiseStream.ts`, and Kinematics draws staged numbers in `packages/kinematics/src/internal/staging-reading/drawNumber.ts`.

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

Geometry owns domain-separated 64-bit seed derivation (`FNV-1a` over UTF-8 bytes separated by `0xff`) in `src/internal/counter-random/deriveSeed.ts` without caller-specific rules. Film names its streams with it in `packages/film/src/internal/room-tone/createRoomToneLoop.ts`, Human its textures in `packages/human/src/internal/skin-appearance/paintHumanTexture.ts`, and Kinematics its staged draws in `packages/kinematics/src/internal/staging-reading/drawScatter.ts`.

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

Geometry owns deriving an exact 52-bit integer draw seed (`parseInt(deriveSeed(String(seed), ...ids).slice(0, 13), 16)`) in `src/internal/counter-random/deriveNumericSeed.ts` without caller-specific rules. The Compiler derives the seed of each part with it in `packages/compiler/src/internal/session/part-model/bindPartTree.ts`. Geometry reads the same core in `src/internal/part-model/findUnreadNames.ts` and `bindPartSpaceQuantities.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/counter-random/deriveNumericSeed.ts`; delegates directly to `deriveSeed` and extracts the leading 52 bits (`13` hex nibbles) without duplicating hashing logic.
- Shape construction: Reviewed and inapplicable; integer seed derivation.
- Spatial queries: Reviewed and inapplicable; hash wrapper.
- Coupling: Reviewed and applied over `deriveSeed`.
- Numerical decisions: Thirteen hexadecimal digits hold 52 bits, so the number is whole and exact in binary64.
- Approximation: Inapplicable. The number is the first 52 bits of `deriveSeed`.

The parity cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryRandom.test.ts`). Direct wrapper builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometryRandom.ts#AutoMovieGeometryRandom.hashFnv1a64

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns 64-bit FNV-1a hashing over any byte iterable in `src/internal/counter-random/hashFnv1a64.ts` without caller-specific rules. `deriveSeed` runs on it, Film names a mix with it in `packages/film/src/internal/film-sound/mixFilm.ts`, and Human addresses skin with it in `packages/human/src/internal/skin-marks/addressHumanSkinTriangles.ts`.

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

Geometry owns the 10-round Philox4x32 counter-based block cipher (`Salmon et al. 2011`) in `src/internal/counter-random/philox4x32.ts` without caller-specific rules. `createRandom` runs on it, and Human draws skin marks and wrinkles with it in `packages/human/src/internal/skin-marks/drawHumanSkinMarks.ts` and `skin-relief/layHumanWrinkleCurves.ts`.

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
