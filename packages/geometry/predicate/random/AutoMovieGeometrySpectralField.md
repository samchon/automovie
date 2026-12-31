# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.density` is the caller's variance density. Geometry only integrates it, so no wind or sea law stands here. Physics gives the Kaimal density in `packages/physics/src/internal/wind/drawGusts.ts` and the Phillips density in `packages/physics/src/internal/fluid-waves/prepareFluidWaves.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [measureBandAmplitude](../../src/internal/spectral-field/measureBandAmplitude.ts) reads eight densities in a band no wider than a factor of two. A wider band is cut at each doubling of its low end and reads eight in each part. Both draw forms read the same points.
- Shape construction: Inapplicable to a density.
- Spatial queries: Inapplicable to a density.
- Coupling: The parts are independent integrals. Their amplitudes add as squares, because a squared amplitude is twice a variance.
- Numerical decisions: [integrateSpectralVariance](../../src/internal/spectral-field/integrateSpectralVariance.ts) scales very small and very large densities and splits the root where the variance leaves the normal range, so an amplitude that binary64 holds is not lost. It clamps the nodes of a band that has almost no width to its ends.
- Approximation: Eight Gauss–Legendre nodes integrate a polynomial through degree 15 exactly in real arithmetic. For an analytic density the error follows from the nearest singularity of its continuation. The 16 bands of the Kaimal gusts have the ratio 1.68, and the bound is below `1e-8` of a band's variance. For the Phillips sea, parts of ratio two give an error within about `1.5e-6` of the whole variance, so below `1e-6` of the whole amplitude. A narrower peak or a step inside one doubling is not resolved, and the documentation of `density` states this limit.

The public and internal cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[drawSpectralWaves](../../src/internal/spectral-field/drawSpectralWaves.ts) calls the density only while it draws. Neighbouring bands share an end, which no node reads, so no density is read twice. The returned waves keep the amplitudes and not the function. Nothing is cached, so another density always gives new amplitudes.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.dispersion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISpectrum.dispersion` gives each drawn wave its angular frequency from its wavenumber. The law comes from outside, because how fast a wave travels is physics, and Geometry only evaluates it. Waves cannot travel without it, so `draw` asks for it. Fields that need no frequency, or find it later, use `drawSpatial` and state no law: the gusts in `packages/physics/src/internal/wind/drawGusts.ts` and the sea in `prepareFluidWaves.ts` do so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: `draw` calls the function once per wave, at the wavenumber of that wave. `drawSpatial` never calls it.
- Shape construction: Inapplicable to a frequency.
- Spatial queries: Inapplicable to a frequency.
- Coupling: Each frequency depends on one wavenumber.
- Numerical decisions: The returned value is stored without further rounding.
- Approximation: Inapplicable. The caller states the law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[drawSpectralWaves](../../src/internal/spectral-field/drawSpectralWaves.ts) stores each frequency on its wave, so a reader of the waves does not call the function again. No index or cache is built.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.draw

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the sum of sinusoids of Tessendorf 2004, sections 3 and 4, for any density, band, direction and surface. `draw` forwards to [drawSpectralWaves](../../src/internal/spectral-field/drawSpectralWaves.ts).

The inputs are a spectrum with its laws and a seed. The result is a list of waves with amplitude, vector, phase and frequency, ready to be summed at any point and second. The density and the dispersion are stated from outside, so the draw holds no law of wind or water. Physics takes the waves of its gusts and seas from the same core through `drawSpatial`, which leaves out the frequency.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each wave costs the density reads of its band, one dispersion call and one phase draw. A spread of zero draws no direction and turns no vector.
- Shape construction: Inapplicable to waves.
- Spatial queries: Inapplicable to waves.
- Coupling: Each band is independent and has a closed form.
- Numerical decisions: The ends of the bands never decrease and stay inside the whole band. If the ratio of the ends overflows, they are found from logarithms. If a product of two ends overflows or is subnormal, the geometric middle multiplies two roots. Bands that are narrower than the spacing of binary64 numbers can share a wavenumber.
- Approximation: One wave at the geometric middle stands for each band, as the documentation states. The squared amplitudes add to twice the integral of the density, whose error the answer for `density` gives. The count of waves is the caller's choice of resolution.

The public cases cover ratios of up to 1000, oblique surfaces and spreads through 180 degrees. They have not run on this revision, in which a band wider than a factor of two takes more than eight reads.

The draws themselves have an independent reference. `src/internal/spectral-field/drawSpectralWaves.test.ts#draws phase i at counter 2i and heading i at 2i + 1 of the seed's spectral stream` computes FNV-1a and Philox4x32-10 in exact integers, checks both against their published vectors and derives the phase and the wave vector of four waves of one seed. It expects the phases bit for bit and the vectors within `1e-14` of their length, on a level and an upright surface at spreads of 0, 40 and 180 degrees. Another name of the stream, another counter, or a heading that turns to the other side or by another share of the spread breaks it. The expectation agrees with the source as read, and the case has not been run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each band starts at the end of the previous one, so the ends are computed once. The direction and the axis of the spread are prepared once for all waves. Wave `i` reads its phase at counter `2i` and its direction at `2i + 1` of the stream `spectral-field` of the seed, so a change of the spread keeps every phase. The case named above expects the same phases at each spread. The function keeps nothing between calls.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.drawSpatial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the same modes for a caller that finds the frequency after it has placed the wave vectors. Physics calls `drawSpatial` for two unrelated fields. In `packages/physics/src/internal/fluid-waves/prepareFluidWaves.ts` the frequency depends on the settled wavenumber. In `packages/physics/src/internal/wind/drawGusts.ts` only the amplitude, wavenumber and phase of a gust are read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function returns amplitude, vector and phase. It calls no dispersion law.
- Shape construction: Inapplicable to waves.
- Spatial queries: Inapplicable to waves.
- Coupling: Each band is independent and has a closed form.
- Numerical decisions: `drawSpatial` and `draw` run the same [drawSpectralWaves](../../src/internal/spectral-field/drawSpectralWaves.ts), so equal spectra give the same bits for the three properties.
- Approximation: The bands and the error of their variance are those of `draw`. A Physics sea with few waves has bands wider than a factor of two, and the added reads change their amplitudes from earlier revisions.

The public comparison with `draw` has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function shares the ends of the bands, the direction and the axis with `draw`. It keeps nothing between calls.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.prepareSample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the closed-form sum of travelling waves with its slope, rate and Gerstner shift.

The input is a list of waves, and then any points and seconds. The result is the value of the field there with its slope, its rate and its sideways shift. It is the reader of the waves that `draw` returns, and it takes any other list of the same form. It adds given waves and holds no law of a fluid. Physics reads gusts in `packages/physics/src/internal/wind/` and seas in `prepareWaveSum.ts`, which need other properties of a sum, so those stay there.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [prepareSpectralFieldSample](../../src/internal/spectral-field/prepareSpectralFieldSample.ts) returns the four documented properties. Each wave takes one phase and one paired [sine and cosine](../../src/internal/binary64/binary64Operations/writeSineCosine.ts), from which all four follow.
- Shape construction: Inapplicable to a sum of waves.
- Spatial queries: Every wave reaches every point, so the sum reads each wave once.
- Coupling: The waves add in closed form.
- Numerical decisions: The waves add in their given order, so equal input gives equal bits. A wave with a zero vector has a zero unit direction and adds no shift.
- Approximation: The sum has no truncation. Its error is the rounding of the phase, the two circular functions and one addition per wave.

The analytic cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation copies every wave with its vector and derives the unit direction from that copy. A later change of the source waves therefore cannot separate a vector from its direction. A reader for changed waves is prepared again. Two scratch numbers belong to the reader, and each wave overwrites both before they are read, so the order of points and seconds does not change a sample.

- satisfied: true
