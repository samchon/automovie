# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.density` declares the caller-supplied variance density as a function of wavenumber for a spectral wave field; it is read by `src/internal/spectral-field/drawSpectralWaves.ts#drawSpectralWaves` when `AutoMovieGeometrySpectralField.draw` or `drawSpatial` integrates the band. The callback contract applies to every admitted spectrum and no implementation here computes mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the variance density at a sampled wavenumber is requested by the field drawer.
- Shape construction: No shape is constructed by the field operation; the callback returns one scalar density.
- Spatial queries: No spatial query is performed; wavenumber is the one-dimensional integration argument.
- Coupling: Wave amplitudes derive from the density and dispersion read at the same sampled wavenumbers, coupling the band integration to the spectral curve.
- Numerical decisions: The drawer samples density at eight points per doubling of wavenumber as documented, and the caller supplies nonnegative values.
- Approximation: The spectrum is represented by finite band samples, so narrower peaks than the sampling density are not resolved as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field drawer calls the supplied spectrum function for each needed sample and retains no cache of density values across independent draws.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.dispersion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.dispersion` declares the angular frequency law at a wavenumber, read only by `AutoMovieGeometrySpectralField.draw` through `src/internal/spectral-field/drawSpectralWaves.ts#drawSpectralWaves`; `drawSpatial` explicitly omits it. It computes no geometric or physical property inside Geometry itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the angular frequency for each drawn wave's wavenumber is requested.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Dispersion is evaluated at the same geometric-middle wavenumber used for amplitude and vector, keeping wave frequency consistent with wavelength.
- Numerical decisions: The callback returns an exact scalar in radians per second; the drawer calls it once per wave.
- Approximation: No extra approximation is added by the caller; however `drawSpatial` deliberately skips dispersion when frequency is determined later.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is invoked per drawn wave without field-level caching; repeated draws with equal seed and spectrum re-evaluate it.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.draw

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`draw` delegates to `src/internal/spectral-field/drawSpectralWaves.ts#drawSpectralWaves`, cutting the spectrum band into equal-ratio parts and drawing one wave per part with deterministic phase and direction spread and dispersion-derived frequency. It covers every admitted spectrum and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered wave list whose squared amplitudes sum to twice the spectrum variance over the band is produced.
- Shape construction: Wavenumbers are geometric middles of equal-ratio band parts and directions spread over the stated half-angle about the nearest axis.
- Spatial queries: No spatial query is performed; direction spread rotates about the surface normal.
- Coupling: Density, band and amplitude normalization are coupled so the total squared amplitude matches the integrated variance; seed and direction coupling keeps draws reproducible.
- Numerical decisions: Band integration samples the density at the defined points per doubling; wave phases and directions come from the seeded random stream.
- Approximation: The band is represented by `count` waves and finite density samples; the caller chooses resolution through count and spectrum definition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call draws all waves from the supplied spectrum and seed with a request-local random stream; no cross-call cache is kept.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.drawSpatial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drawSpatial` delegates to `src/internal/spectral-field/drawSpectralWaves.ts#drawSpectralWaves` with spatial-only mode, returning amplitudes, wave vectors and phases in increasing wavenumber order without evaluating any dispersion law. It serves callers that determine frequency after placing vectors and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the spatial modes (amplitude, vector, phase) are produced; no frequency is computed.
- Shape construction: Band parts, wave vectors and direction spread follow the same geometry as `draw`.
- Spatial queries: No spatial query is performed.
- Coupling: The spatial-only path shares band integration and seeding with `draw` while omitting the dispersion callback entirely.
- Numerical decisions: Density is sampled identically and amplitudes normalized to the band variance; no dispersion call occurs.
- Approximation: The same finite-wave band representation applies; unresolved narrow spectral features remain bounded by the documented sampling.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call uses a fresh request-local stream and returns plain wave data with no retained cache.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.prepareSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSample` delegates to `src/internal/spectral-field/prepareSpectralFieldSample.ts#prepareSpectralFieldSample`, binding a closed-form reader of wave sum, gradient, rate and Gerstner shift for a supplied wave list. It reads no seed, refuses nothing, applies to any wave list and computes no mass or geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only value, gradient, rate and shift at the requested point and second are produced.
- Shape construction: Waves are closed-form sinusoids evaluated directly; no mesh or shape is constructed.
- Spatial queries: Evaluation sums wave contributions at the world point and time without spatial indexing.
- Coupling: Each wave's amplitude, vector, frequency and phase are combined once per sample to keep value, gradient, rate and shift consistent.
- Numerical decisions: Cosine and sine are evaluated in binary64 with exact wave-vector dot products; no iteration or tolerance is involved.
- Approximation: The closed-form sum is exact for the supplied finite wave list; no truncation is added by the reader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned reader captures the wave list once and reuses any derived constants across probes without mutating the list or using a global cache.

- satisfied: true
