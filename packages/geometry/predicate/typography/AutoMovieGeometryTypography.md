# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.buildRaisedLettering

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`buildRaisedLettering` delegates to `src/internal/typography-layout/buildRaisedLettering.ts#buildRaisedLettering`, laying out authored text and extruding closed raised lettering with ordered findings for omitted or overflowing parts. Font layout and glyph geometry are Geometry's text-shape responsibility for every admitted font source, and the operation is an explicitly requested shape construction rather than an animation path.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the raised-lettering mesh and findings needed by the requested text geometry are built; no collision or motion product is computed.
- Shape construction: Contours are flattened within tolerance, triangulated and extruded into closed letter solids whose depth is the requested depth.
- Spatial queries: No spatial query is performed.
- Coupling: Layout, outline generation and extrusion remain coupled in the internal builder so faces and bounds share one contour truth.
- Numerical decisions: Chord flattening uses the caller's tolerance, and triangulation and winding use exact sign predicates from the shared planar region builders.
- Approximation: Curves are flattened within the stated tolerance; omitted letters and box overflow are reported as findings rather than silently accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares its own font layout and tessellation; nothing is retained across calls and no module-level cache is used. Independent calls over equal input produce equal meshes and findings.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.prepareTextGeometry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareTextGeometry` delegates to `src/internal/typography-layout/buildTextGeometry.ts#buildTextGeometry`, laying out and triangulating authored text with findings for omitted or overflowing parts. It serves every admitted font-source declaration and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the requested tessellation and findings are produced.
- Shape construction: Glyph outlines follow the same layout and triangulation as raised lettering, with the producing contours checked against source bounds.
- Spatial queries: No spatial query is performed.
- Coupling: Text layout, line breaking and glyph region construction are shared with the raised-lettering path.
- Numerical decisions: Winding and containment rely on exact binary64 predicates in the planar region core.
- Approximation: Curve flattening follows the caller's tolerance and faults are reported instead of hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call builds its own layout result from the supplied inputs; no cross-request cache is used and results depend only on those inputs.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.flattenQuadratic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`flattenQuadratic` forwards to `src/internal/typography-layout/flattenQuadratic.ts#flattenQuadratic`, approximating one quadratic Bezier arc by chords within a positive maximum chord error. It handles any finite endpoints, control point and tolerance uniformly and requests no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the chord polyline within the requested error bound is produced.
- Shape construction: The number of subdivisions derives from the curve's second derivative and the tolerance, and points are evaluated on the quadratic itself.
- Spatial queries: No spatial query is performed.
- Coupling: The error bound and subdivision count are derived in one routine so the returned chords satisfy the stated deviation.
- Numerical decisions: Step count uses a positive tolerance and scale-safe evaluation to avoid overflow on large coordinates.
- Approximation: Error is bounded by the maximum chord deviation formula; endpoints and control are preserved exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and allocates only the returned point list; no cached tessellation is retained.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.breakTextLines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`breakTextLines` has two overloads: with a width-fitting predicate it delegates to `src/internal/typography-layout/breakTextLines.ts#breakTextLines`, and without one it returns `prepareTextLines` from `src/internal/typography-layout/prepareTextLines.ts`. Both follow Unicode Standard Annex #14 break opportunities for all text and compute no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the available line-break positions or the lines accepted by the caller's predicate are produced.
- Shape construction: No glyph shape is constructed; text is segmented at forced and discretionary break points.
- Spatial queries: No spatial query is performed.
- Coupling: The reusable break map and one-width line selection share the same break opportunity logic.
- Numerical decisions: Break classes follow Unicode code-point rules with no coordinate arithmetic beyond caller predicate evaluation.
- Approximation: Line breaking is exact for the stated Unicode rules; no visual approximation is introduced here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The one-shot call reuses prepared break positions within the same invocation; the reusable overload returns a closure over the prepared break opportunities and retains no global state.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.needsShaping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`needsShaping` delegates to `src/internal/typography-layout/needsShaping.ts#needsShaping`, reporting whether text contains joining letters, right-to-left scripts or combining marks that require an external shaping engine. It reads only the input text and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the shaping requirement flag is produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The shaping classification lives with the text layout module so layout can signal when its own placement is insufficient.
- Numerical decisions: Classification is by Unicode properties and code points, with no numeric tolerance.
- Approximation: The check is conservative: any script or mark needing shaping returns true rather than guessing placement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation scans the given string directly with no allocation beyond its character iteration and keeps no hidden cache.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.layoutText

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`layoutText` delegates to `src/internal/typography-layout/layoutText.ts#layoutText`, placing glyphs in the supplied metre-sized box and reporting missing glyphs or overflow as constraint errors. It covers every decoded font and text input and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only positioned glyph layout plus findings for unmatched characters and box overflow are produced.
- Shape construction: Glyph advances and line boxes are read from the supplied font records; outlines are not tessellated here.
- Spatial queries: No spatial query is performed; placement is direct layout arithmetic.
- Coupling: Line breaking, shaping advisories and box fit are coupled within the layout owner so positions agree with breaks.
- Numerical decisions: Advances accumulate in binary64 with bounds checks against the box; missing glyphs are omitted with findings.
- Approximation: Text that does not fit is placed past the box and reported rather than clamped or scaled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call lays out the given text against the supplied font and box without retaining state; repeated calls rebuild independently and deterministically.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.regionsOfGlyph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`regionsOfGlyph` delegates to `src/internal/typography-layout/regionsOfGlyph.ts#regionsOfGlyph`, flattening one glyph's contours at the requested scale and tolerance and bounding the ink they wind around. It handles every glyph shape and produces planar regions and constraint findings only, with no mass or inertia work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only planar ink regions and findings for each glyph are produced.
- Shape construction: Quadratic contours are flattened within tolerance and closed contours are assembled into outer and hole regions.
- Spatial queries: No spatial query is performed beyond planar containment classification inside region assembly.
- Coupling: Contour flattening and planar region construction share tolerance-driven subdivision so holes align with outers.
- Numerical decisions: Winding and containment use exact predicates in the planar region core.
- Approximation: Curve chords stay within the tolerance; invalid or degenerate contours are reported rather than accepted as area.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call builds its own region list from the glyph without a retained cache; equal inputs give equal ordered regions.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.validateFontSources

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`validateFontSources` delegates to `src/internal/typography-layout/validateFontSources.ts#validateFontSources`, admitting font-source records against an optional production asset ledger and appending diagnostics to the caller's sink. It covers every declared font source and performs no geometric calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only admission findings for the supplied font-source list are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Ledger authorization and source-record checks are held in one validator so diagnostics share paths and wording.
- Numerical decisions: No numeric measurement is involved beyond schema fields carried into findings.
- Approximation: No approximation is used; unauthorized or malformed sources are diagnosed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The validator reads its inputs and appends only; it keeps no cache and does not mutate the supplied sources or ledger.

- satisfied: true
