# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.density` is the caller-supplied nonnegative variance spectral density callback `S(k)` consumed by `AutoMovieGeometrySpectralField.draw` and `drawSpatial` so wind, sea, and sway share one spectral discretization without caller-specific rules. Earlier checks passed across constant and rational spectra `1 / (1 + k)` in `src/random/AutoMovieGeometrySpectralField.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [Quadrature](../../src/internal/spectral-field/integrateSpectralVariance.ts) reads eight densities per band for both draw modes. The earlier one-read claim confused density with dispersion.
- Shape construction: Reviewed and inapplicable; spectral density callback.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed and applied; decouples domain-specific spectral laws from Geometry's wave synthesis.
- Numerical decisions: Reviewed and applied; produces total squared amplitude equal to twice band variance to `1e-12` (`AutoMovieGeometrySpectralField.test.ts`).
- Approximation: Eight-point Gauss–Legendre quadrature integrates polynomials through degree 15 in exact arithmetic. The [public constant-density control](../../src/random/AutoMovieGeometrySpectralField.test.ts) cannot establish a uniform error for arbitrary callbacks. Geometry needs current callback and variance results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[Band drawing](../../src/internal/spectral-field/drawSpectralWaves.ts) shares consecutive endpoints and samples density at eight interior nodes each. No density callback survives in a wave. Geometry needs current [full and spatial comparisons](../../src/random/AutoMovieGeometrySpectralField.test.ts) including callback counts.

- satisfied: false

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.dispersion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.dispersion` is the caller-supplied angular-frequency dispersion callback `omega(k)` consumed by `AutoMovieGeometrySpectralField.draw` and skipped completely by `drawSpatial` without caller-specific rules. Earlier checks verified `calls === count` in `draw` and `calls === 0` in `drawSpatial` at `count = 8, 16` in `src/random/AutoMovieGeometrySpectralField.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; evaluated exactly `count` times in `draw` and `0` times in `drawSpatial` (`AutoMovieGeometrySpectralField.test.ts:26-30`).
- Shape construction: Reviewed and inapplicable; dispersion callback.
- Spatial queries: Reviewed and inapplicable; callback interface.
- Coupling: Reviewed and applied; decouples physical dispersion from generic wave superposition.
- Numerical decisions: Reviewed and applied; each wave carries `frequency === dispersion(k)` to `1e-12` (`AutoMovieGeometrySpectralField.test.ts`).
- Approximation: Reviewed and inapplicable; caller-defined dispersion law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Request-scoped callback evaluated once per mode during `draw` and stored on each returned `IWave.frequency` (`AutoMovieGeometrySpectralField.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.draw

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns drawing deterministic travelling wave modes (`IWave[]`) from any variance spectrum and dispersion law over a logarithmic wavenumber band in `src/internal/spectral-field/drawSpectralWaves.ts` (Tessendorf 2004 sections 3-4) without caller-specific rules. Earlier checks passed across arbitrary directions, normals, wide bands `0.02..20`, spread angles `0..180`, seed determinism, and Parseval energy identity in `src/random/AutoMovieGeometrySpectralField.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [Wave drawing](../../src/internal/spectral-field/drawSpectralWaves.ts) makes eight density calls and one dispersion call per band. The former one-density claim was incorrect. Zero spread now skips all direction draws and rotations. Phase keeps counter `2i`. The drawing code uses logarithmic interpolation when the band ratio overflows and multiplies square roots when the product is subnormal or overflows. The [quadrature center](../../src/internal/spectral-field/integrateSpectralVariance.ts) uses the shared midpoint. Geometry needs same-revision extreme-band and counter results.
- Shape construction: Reviewed and inapplicable; wave-spectrum discretization.
- Spatial queries: Reviewed and inapplicable; `O(count)` mode generation.
- Coupling: Reviewed and applied in closed form so `sum(amplitude^2)` equals twice discretized band variance (`<= 1e-12` / `1e-9` across all tested bands).
- Numerical decisions: Deterministic phases and independent spread counters preserve draw identity. Very narrow bands can collapse to adjacent binary64 endpoints, so strict ordering requires representable interior modes.
- Approximation: Reviewed and applied; equal-ratio logarithmic band midpoint discretization matches analytical band energy (`2 * (highest - lowest)`) across wide ratios (`1000:1`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls; callers draw `waves` once per spectrum/seed and pass them to `prepareSample` (`AutoMovieGeometrySpectralField.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `drawSpectralWaves.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.drawSpatial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns drawing spatial wave modes (amplitudes, wave vectors, phases) without evaluating dispersion in `src/internal/spectral-field/drawSpectralWaves.ts` without caller-specific rules. Earlier checks verified `0` dispersion calls, `edges <= count + 1`, and exact equality of `{ amplitude, vector, phase }` with `draw` at `count = 8, 16` in `src/random/AutoMovieGeometrySpectralField.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `drawSpectralWaves.ts`; skips `dispersion` completely (`calls === 0` vs `calls === count` in `draw` at `count = 8, 16`, `AutoMovieGeometrySpectralField.test.ts:26-32`).
- Shape construction: Reviewed and inapplicable; spatial mode generation.
- Spatial queries: Reviewed and inapplicable; `O(count)` mode generation.
- Coupling: Reviewed and applied via shared `drawSpectralWaves` without duplicating spectrum math.
- Numerical decisions: Reviewed and applied; exact equality of `{ amplitude, vector, phase }` with `draw` previously verified in `AutoMovieGeometrySpectralField.test.ts`.
- Approximation: Reviewed and applied; same logarithmic band discretization as `draw`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls sharing `drawSpectralWaves` (`AutoMovieGeometrySpectralField.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.prepareSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns preparing closed-form multi-wave superposition evaluation (`value`, `gradient`, `rate`, and Gerstner `shift`) in `src/internal/spectral-field/prepareSpectralFieldSample.ts` (Tessendorf 2004 section 3) without caller-specific rules. Earlier checks passed against analytical `cos`/`sin` closed forms, empty wave lists, zero-vector DC waves, and multi-wave configurations in `src/random/AutoMovieGeometrySpectralField.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [Sampling](../../src/internal/spectral-field/prepareSpectralFieldSample.ts) used separate trigonometric reductions and divided by wave length per probe. The reader now prepares each unit direction once and uses [one reduction](../../src/internal/binary64/binary64Operations/writeSineCosine.ts) for both trigonometric outputs. For n waves and q probes this requires nq paired evaluations and no per-probe direction divisions instead of up to 3nq. The current cost and shift error remain unverified.
- Shape construction: Reviewed and inapplicable; analytical scalar/vector wave field.
- Spatial queries: Reviewed and inapplicable; direct linear sum over `waves.length`.
- Coupling: Reviewed and applied in closed form with zero iterative solving.
- Numerical decisions: The [analytical cases](../../src/random/AutoMovieGeometrySpectralField.test.ts) require `1e-12` agreement. A zero vector normalizes to zero. The historical CI result predates the paired evaluator.
- Approximation: The finite sum is evaluated in input order. Precomputing the unit vector changes rounding of the shift, which requires a new comparison.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shallow wave copy retained mutable vectors alongside fixed lengths. [Preparation](../../src/internal/spectral-field/prepareSpectralFieldSample.ts) now copies each vector and derives its unit direction from that copy. The two trigonometric slots belong to the reader and are overwritten together after the point reads. No source vector remains live in the reader. The [public cases](../../src/random/AutoMovieGeometrySpectralField.test.ts) need edit and undo coverage.

- satisfied: false
