# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.buildRaisedLettering

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/buildRaisedLettering.ts` checks relief depth and asks `shapeText` for extruded ink. Each accepted placement translates the cap and wall vertices, copies normals and UVs and rebases the indices. The public solid case in `src/typography/AutoMovieGeometryTypography.test.ts` uses an L, a counter in O and overlapping bars. It also expects the same L beside a missing Z and a finding for Z. No current run establishes these results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An invalid depth stops before layout. `shapeText` rejects nonpositive tolerance and waits for valid layout dimensions before indexing fonts. Neither path measures mass.
- Shape construction: `extrudePlanarRegion` makes both caps and side walls once per distinct usable region. The public case compares volume with 0.1 square metres times 0.01 metres and pairs directed edges by position across separate normals for O and +.
- Spatial queries: The ink stage resolves winding through `regionsOfGlyph`. Once the contours are known, extrusion needs no nearest point or spatial tree.
- Coupling: One font and code point at one scale, tolerance and depth determine a local solid. Placement changes only translation and index origin. A failed region excludes that glyph and leaves its findings.
- Numerical decisions: The range decisions precede extrusion. The directed edge comparison must also reject zero length and duplicate directed edges. No exact 3D sign is needed to translate a valid solid.
- Approximation: The chord tolerance belongs to the scaled outline. `regionsOfGlyph` subtracts eight times the product of machine epsilon and the largest scaled coordinate plus eight minimum subnormal units for scaling and the local contribution to translation. `shapeText` reserves the placement contribution. The curve calculation covers its own sample rounding. A range finding for one contour leaves other glyphs eligible. `buildRaisedLettering` maps the two prism levels to zero and the authored depth by sign, including when the half depth rounds to signed zero. Test both cap heights and all side seams.

The former focused result on an earlier working tree predates the edge and layout changes. Compare geometry, finding order and formation counts with independent per-occurrence extrusion on this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`shapeText.ts` now receives the faces indexed by `layoutText` after validation and inserts each successful or rejected form once. A repeated letter therefore needs one contour read against N independent reads. `AutoMovieGeometryTypography.test.ts` requests 8 and 16 instances and restores the original text and depth after changing both. No entry survives the call. The restored buffers, findings and work counts await execution and independent review.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.prepareTextGeometry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/buildTextGeometry.ts` supplies `triangulateRegion` to `shapeText` and places the surviving ink at z = 0 with positive Z normals. It returns a partial tessellation beside layout and contour findings, or null if errors leave no triangles. The public ink case in `src/typography/AutoMovieGeometryTypography.test.ts` compares LZ with L and checks the missing code point. That case remains unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the front triangulation runs. The raised lettering case for the same font additionally requires back and side faces. No mass reader consumes either mesh.
- Shape construction: Each distinct glyph contributes one triangulation per surviving region. The O case compares triangle area to outer area minus hole area. The crossing bars must join into twelve corners with area 0.11 square metres.
- Spatial queries: `glyphNeighbours` filters candidates before winding. `buildTextGeometry` only offsets vertices and indices after triangulation. No second contour search is needed per occurrence.
- Coupling: Wrapping and fallback selection determine the font and placement before forming ink. A failed component prevents a partial letter while other letters remain eligible.
- Numerical decisions: The public ink case checks positive oriented triangles and identical buffers on repeat. Planar joins and triangulation still need independent boundary and ordered error controls.
- Approximation: `flattenQuadratic` works in metres before the translations. The O case compares area with the analytic area using perimeter times tolerance. For control magnitude M and placement magnitude P the added rounding allowance per coordinate is 32 ε M + 2 ε P + 32 minimum subnormal units, assuming representable sums. The ideal Bernstein weights sum to one and linearly interpolated endpoint errors cannot exceed the larger endpoint error. Compare the final chords and ordered findings separately from area.

Run the current flat text, contour and planar triangulation cases together with their consumers. The historical 23 focused passes on an earlier working tree do not establish this revision.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`shapeText` shares the validated font tables and local forms within one build. It reserves up to one quarter of the tolerance for translation and `regionsOfGlyph` subtracts the scaling and evaluation allowance before subdivision. For large offsets the builder retains the boundaries to measure each addition residual with FastTwoSum. An excessive residual gives a finding for that occurrence. The public repetition case changes L to O and back at 8 and 16 placements. It expects one contour read for a repeated glyph and fresh parity on restoration. A cold build per letter needs N reads. No cross-call state participates. The new map insertion and validation order need a current comparison including rejected glyphs.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.flattenQuadratic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/flattenQuadratic.ts` converts three planar control points and a positive tolerance into a polyline with the supplied endpoints. `regionsOfGlyph` consumes all but the closing endpoint of each segment. The public chord case in `src/typography/AutoMovieGeometryTypography.test.ts` specifies a 13-chord arc, a straight segment and a zero tolerance refusal. Current observations are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only interior samples need evaluation. For n chords this gives n minus one polynomial evaluations, against n plus one if both known endpoints were evaluated again.
- Shape construction: With D = start − 2 control + end, the deviation from linear interpolation on one interval of length h is D times the product of the two signed parameter distances to its ends. Its norm peaks at |D| h² / 4.
- Spatial queries: No point search determines subdivision. The generating quadratic supplies the bound directly.
- Coupling: All intervals share D. The smallest uniform count meeting the real parameter-matched bound is the ceiling of the square root of |D| divided by four times the tolerance, with a minimum of one.
- Numerical decisions: The second difference uses two differences from the control. A power of two rescales coordinates near overflow. More than 2³² − 2 chords would exceed the maximum array length once both endpoints are present and raises a range error.
- Approximation: The public case samples the 13 chords and measures every midpoint at scales 0.0001, 1 and 10000. The fast path compares the proposed count and its predecessor with a 32 ε coordinate allowance plus 32 minimum subnormal units. This covers the two differences, sum, norm and division. An ambiguous count or an extreme interior evaluation uses the exact dyadic grid. For bend squared S and tolerance T in grid units, the greatest failing count for S > 0 is the integer fourth root of floor((S − 1)/(16 T²)). The fallback evaluates each Bernstein numerator as an integer and rounds its quotient once.

An exact bend just above a subdivision threshold can round to the threshold and lose one required chord. At an exact threshold a rounded interior sample can also consume the last of the chord allowance. Compare the integer Bernstein numerator with the rounded output on a common grid before accepting an ambiguous count. Compare the scaled and direct evaluations on identical arcs, including the array limit. No run or proof on the changed arithmetic is available.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each arc computes a single bend and returns new endpoint tuples. Subdivision depends only on those three points and the tolerance. `shapeText` shares the resulting forms across placements. The scale controls in `AutoMovieGeometryTypography.test.ts` have no current execution result. Repeat and restored coordinates still need comparison with a fresh call.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.breakTextLines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/breakTextLines.ts` separates mandatory breaks, determines direction per paragraph and passes candidate lines to the supplied width predicate. The public wrapping case in `src/typography/AutoMovieGeometryTypography.test.ts` expects a space break, an explicit newline and a visible hyphen at a soft break. The current segmentation implementation has no verified result here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For a paragraph of P nonempty pieces the first piece starts a line and the other P − 1 pieces each trigger one fit call. The 16 and 32 word controls compare calls with character count. Callback work depends on the supplied function. `breakTextLines` now scans each piece once for zero-width breaks and trims only that piece. N equally sized appends previously trimmed prefixes of total length proportional to N(N + 1)/2. A fit function can still inspect every character of every candidate.
- Shape construction: Only strings and directions are produced. An oversized indivisible piece remains whole without glyph construction.
- Spatial queries: `cutTextPieces` uses grapheme boundaries and a word segmenter for adjacent dictionary characters. Spatial indexes cannot determine legal breaks.
- Coupling: Direction, legal boundaries and width are separate inputs. The failed candidate leaves the previous line trimmed and starts the next with the same piece. No width solver runs.
- Numerical decisions: Character classes and the callback boolean determine each break. No geometric signs or rounding thresholds are involved.
- Approximation: The rules in `cutTextPieces.ts` implement a tailored set of breaks. The ASCII class table comes from the same patterns. General Unicode conformance cannot be inferred from the word controls.

Compare the callback sequence, directions and final strings with the mandatory, dictionary and soft hyphen cases in `src/internal/typography-layout/breakTextLines.test.ts` and the public suite. No current run is recorded.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Word starts are prepared at most once per paragraph that encounters adjacent dictionary characters. Other paragraphs use no word index. Only the segmentation rules and segmenters are shared between calls. A stateful `fits` callback precludes reusing its answers. Current work counts and repeated invocation order remain unverified.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.needsShaping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/needsShaping.ts` detects right-to-left letters, the additional joining scripts and nonignorable marks left after composition. `layoutText` reports the limitation while retaining the simple layout. `src/typography/AutoMovieGeometryTypography.test.ts` distinguishes Hebrew, Mongolian and a separate accent from a composed accent. The current consumer path has no run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An ASCII-only string exits before composition. Otherwise the classifier stops at the first qualifying character of the composed text. The public case requires zero normalization calls for 64 and 128 ASCII letters.
- Shape construction: No glyph or outline is required to classify a Unicode string. Layout handles font selection separately.
- Spatial queries: Membership depends on Unicode properties. Bounds and witness searches have no role.
- Coupling: `composeMarks` joins eligible marks and Korean syllable parts before testing residual marks. Layout now supplies its composed string so classification and glyph mapping see the same code points.
- Numerical decisions: The ordered regular expression tests classify characters without a numerical predicate. A default ignorable mark alone does not trigger the mark rule.
- Approximation: These script and category rules make a discrete routing decision. They do not estimate a rendered width or claim to replace a shaping engine.

The public script controls and the new single-composition path require current consumer checks and independent review.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only fixed regular expressions persist. A direct non-ASCII call composes its own text. `layoutText` already needs that result and now passes it to the classifier. A decomposed cluster should normalize once instead of twice through layout. The ASCII count alone does not establish this saving. The Geometry typography suite must compare composed and decomposed inputs and an undo.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.layoutText

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/layoutText.ts` reads primary and fallback metrics, the box and alignment. It retains overflowing lines and excludes unmapped characters with findings. Invalid dimensions or alignment return no layout. The public advances case in `src/typography/AutoMovieGeometryTypography.test.ts` covers kerning, fallback scales, alignment, baselines and overflow. Its current outcome is unknown.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Layout reads no contours. It now publishes face maps to `shapeText` only after static admission. Invalid dimensions need zero font indexes versus one per face in the former eager geometry path.
- Shape construction: Glyph positions and line widths are the final data. The flat and raised consumers alone request triangulation or extrusion.
- Spatial queries: `appendText` reads the first matching face in order and now uses the successful lookup directly for the advance. There is no geometric nearest match.
- Coupling: `cutTextPieces` supplies legal boundaries. Accumulation keeps the previous glyph for kerning and rolls back rejected candidates. `layoutText.test.ts` checks that A-A stays within 1.4 metres with the cross-piece kern.
- Numerical decisions: `fitsCounts` uses four rounding operations per glyph plus a margin for the comparison. Height uses a ten-operation allowance. Cancellation and binary64 boundary cases need independent controls.
- Approximation: No fitted metrics replace the supplied font. The line pitch uses the primary ascender, descender and gap. The visible soft hyphen uses the chosen font and scale.

Compare all lines and ordered findings with full candidate layout. `src/internal/typography-layout/layoutText.test.ts` counts advance reads at 10 and 20 pieces and font reads through geometry. Current results are pending.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Layout shares composed text with `needsShaping` and its face maps with the geometry callback. `fontFaces` indexes glyphs and packed kerning pairs once per face per call. The glyph map is no longer searched again after a hit. The callback never runs on invalid layout. Compare normalization, face and advance reads under fallback changes and undo. A trailing-space candidate after a discretionary hyphen now copies at most one preceding glyph to measure its kern, against the full prefix before. The missing-character set consumes first occurrences in line order without flattening a second list. No retained index or current proof is available.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.regionsOfGlyph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/regionsOfGlyph.ts` scales and flattens the contours. Collinear rings are dropped. Self-intersections and touching boundaries use `boundCoveredRegions` with nonzero winding. Join failures identify the offending glyph at the contours path. The public outline case in `src/typography/AutoMovieGeometryTypography.test.ts` covers holes, overlap, repeated and cancelling contours, collapse and nonpositive tolerance. Current results and the zero-width failure remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each arc contributes all but its endpoint without copying a prefix. Classification emits only planar regions. No triangles, extrusion or mass are needed.
- Shape construction: A simple ring changes the ink boundary when winding passes to or from zero. Among containing outer rings the one with most ancestors owns the hole. The disjoint boundaries make these ancestors a chain.
- Spatial queries: `glyphNeighbours.ts` computes each box once. The sweep uses three times the greatest ring rounding allowance before `ringsMeet` uses the pair allowance. Containment requires box inclusion. `glyphNeighbours.test.ts` expects 4N x reads on N separated squares against 4N(N − 1) for rebuilding both boxes per pair. Overlapping boxes can still require quadratic work.
- Coupling: Each candidate needs at most one `placeInRing` decision. The compacted lists serve both winding and hole assignment. Formerly a hole could repeat the same containment probe when choosing its parent.
- Numerical decisions: `orient2d` rejects collinearity and gives the turn at the lexicographically least corner of a simple ring. This convex corner avoids an area comparison that can underflow or overflow. `upperSum` rounds three times the maximum allowance and each extended upper coordinate outward. Since the pair allowance is monotone in the largest coordinate, dropping an expired upper bound cannot lose a pairwise boundary hit. Exact predicate and boundary controls remain outstanding.
- Approximation: The chord budget applies to scaled quadratics. Crossing outlines use the full planar join. A chord bound alone cannot certify topology when branches approach within that budget.

Compare accepted regions, omitted contours and ordered join failures with the independent winding control and count reads at 8 and 16 pairs. The existing public and helper cases have no current run.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Ring boxes belong to one sweep. The same boxes feed `ringsMeet`, and the filtered containment lists live only through assignment of the holes. A crossing discards that path and invokes the planar join once. `shapeText` retains the formed glyph only for that layout. Compare repeated and restored glyphs with direct formation and count the intersection fallback separately. Current proof is missing.

- satisfied: false

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.validateFontSources

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/validateFontSources.ts` appends source findings to the supplied sink in declaration order. A duplicate ID precedes that record's data or asset findings. The public ledger case in `src/typography/AutoMovieGeometryTypography.test.ts` specifies the paths and reasons for bad data, digest, origin, duplicate ID and missing asset. No current result is recorded.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The first adopted asset with a ledger triggers path indexing. Empty and embedded-only lists now read zero ledger paths against A in the eager version with A records. An adopted source selecting the final asset now reads one path against A in the former full index. Reverse traversal preserves last-declaration precedence. No font binary is decoded.
- Shape construction: Data syntax, provenance and production use are independent of glyph shapes. No outlines or mass properties are requested.
- Spatial queries: Exact paths select records. Geometric pruning cannot establish a licence or a typed use.
- Coupling: A missing record stops only that source's licence and use checks. A present record can yield both findings. An omitted ledger leaves asset admission to its owner.
- Numerical decisions: `isPaddedBase64`, the digest pattern and the trimmed origin govern embedded data. Asset admission matches production, font consumer kind and source ID. No tolerance or geometric sign applies.
- Approximation: IDs and ledger paths are compared literally. Truncating the displayed data prefix does not truncate the validated data.

Run the public ordered failure case and compare direct and indexed admission on identical records. Missing and repeated asset uses need independent work and finding controls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ID set and path map are local to one call. Each of A ledger paths is read at most once. A hit leaves all earlier unrequested paths unread. Each of N asset references reads its path once, including diagnostics. The public 8 and 16 source cases count paths and lookups. For N IDs using one file with N corresponding uses in order, the reader resumes at the first unread use and keeps qualifying IDs. This requires N use visits against N(N + 1)/2 for independent searches. Compare the shared-record work and results after a use edit and undo. The new demand path is unverified.

- satisfied: false
