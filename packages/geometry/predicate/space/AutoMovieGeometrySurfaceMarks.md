# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/surface-marks/prepareSurfaceMarks.ts#prepareSurfaceMarks`, dividing a surface where moving solids press it and preparing depth over time with retention share. It handles every admitted solid/surface set, rejects surface-less solids and excessive triangle counts, and computes no body mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the subdivided surface, moved vertex list, depth reader and middles are produced.
- Shape construction: Surface triangles are subdivided only where solids press, adding corners to show dents; solid widths guide subdivision resolution.
- Spatial queries: Presses sample solid support against surface triangles locally as the solid moves; no global spatial index is built.
- Coupling: Solid places across seconds and surface subdivision are coupled so continuous tracks leave no gaps down to the stated resolution.
- Numerical decisions: Depths are computed in binary64 from posed solid surfaces; invalid or surface-less solid presses are errors.
- Approximation: Thin solids below the stated width fraction can leave gaps between corners as documented; depth between rows changes linearly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The surface and time schedule are prepared once and returned with the reader; no module-level cache is kept.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPrepared.read` declares reading how deep each moved corner lies below its rest place at a second, implemented by `src/internal/surface-marks/prepareSurfaceMarks.ts#prepareSurfaceMarks`. It applies to any admitted second and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the depth array over moved corners at the requested second is returned.
- Shape construction: No shape is constructed; depths read the prepared press history.
- Spatial queries: No spatial query is performed at read time.
- Coupling: Retention share and per-second depths are coupled in the prepared schedule.
- Numerical decisions: Depth interpolation uses binary64 arithmetic and returns Float32Array as declared.
- Approximation: Between supplied rows depth changes linearly; binary32 output is the declared precision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader reuses the prepared surface and depth history across repeated reads without rebuilding; no global cache is used.

- satisfied: true

# src/space/AutoMovieGeometrySurfaceMarks.ts#AutoMovieGeometrySurfaceMarks.preparePassingParts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`preparePassingParts` delegates to `src/internal/surface-marks/preparePassingParts.ts#preparePassingParts`, returning a reader that tells how many even parts a solid's motion must divide into so its marks join in a track, given two places and the surface box. It covers every admitted solid kind and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the subdivision count for the motion is produced.
- Shape construction: The solid's support width is read once; motion between places is treated as even with less than half a turn.
- Spatial queries: The surface box and solid extent determine whether the solid counts and how far it can separate marks.
- Coupling: Solid width, repose/gap resolution and path box are coupled so the returned count keeps consecutive marks connected.
- Numerical decisions: Width thresholds and turn bounds use binary64 values as documented; terrain and extent-less solids return one.
- Approximation: The straight-line even motion assumption is the documented approximation for the interval between supplied places.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solid is read once during preparation and its width reused by every call of the returned reader; no hidden cache exists.

- satisfied: true
