# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.buildRaisedLettering

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/buildRaisedLettering.ts` checks the relief depth and asks `shapeText` for extruded ink. Each placement translates the cap and wall vertices, copies normals and UVs and rebases the indices. No branch knows a letter, a font or a caller, and the only threshold is a positive depth. The public solid case in `src/typography/AutoMovieGeometryTypography.test.ts` uses an L, a counter in O and overlapping bars.

A font, a text, its layout and a depth in metres give one mesh of closed letters that rise from z = 0. Geometry owns the construction of shapes and extrusions, and this one reads no scene, face or material. The caller places the mesh on whatever carries it. A model that shows its letters in relief needs these solids, while flat ink on a face needs `prepareTextGeometry`, which shares the layout and outlines but makes no backs or walls. `src/internal/typography-layout/buildRaisedLettering.test.ts` compares texts of a plain letter, one with a hole and one of crossing bars with the same letters raised one by one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An invalid depth stops before layout. `shapeText` rejects a nonpositive tolerance and indexes fonts only after the layout dimensions are valid. Neither path measures mass.
- Shape construction: Applied. `extrudePlanarRegion` makes both caps and the side walls once per region of a distinct glyph. The public case compares volume with 0.1 square metres times 0.01 metres and pairs directed edges by position for O and +.
- Spatial queries: Reviewed. `regionsOfGlyph` resolves winding in the ink stage. Extrusion then needs no nearest point or spatial tree.
- Coupling: Applied. One font and code point at one scale, tolerance and depth determine a local solid. Placement changes only the translation and the index origin. A failed region excludes that glyph and leaves its findings.
- Numerical decisions: Reviewed. The range decisions precede extrusion. Translating a valid solid needs no exact 3D sign.
- Approximation: Applied. The chord tolerance belongs to the scaled outline. `regionsOfGlyph` subtracts eight times the product of machine epsilon and the largest scaled coordinate, plus eight minimum subnormal units, for scaling and the local part of the translation. `shapeText` reserves the part of the placement. `buildRaisedLettering` maps the two prism levels to zero and the authored depth by sign, also when half the depth rounds to signed zero.

A text of N letters with D distinct ones needs D extrusions, against N when each occurrence is formed alone.

`src/internal/typography-layout/buildRaisedLettering.test.ts` states these promises against letters raised one by one. "a text is its letters raised alone and set by advance and kerning" detects a wrong place, normal or index. "each distinct letter is formed once, where raising each occurrence forms every one" bounds the outline reads by 3 at 5 and 10 letters, which separate builds exceed. "findings follow the layout and then the letters, each once, and the other letters stay" detects a lost, repeated or misplaced finding. "a depth whose half rounds to zero still parts the two caps" detects a solid without thickness.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`shapeText.ts` takes the font faces that `layoutText` indexed, so a call indexes each font once. It keeps one form per number made of the font's order and the code point, also for a glyph that could not be formed. The first occurrence forms the glyph and every later one reads the form. The maps live inside the call. Nothing is retained after it, so an edit or an undo is a fresh calculation from the given inputs, and no stale result can appear. Colour and mass are not inputs. The public repetition case requests 8 and 16 instances, expects one contour read and compares the restored text and depth.

The source settles this answer. The case has not run since the line-break rules changed, and independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.prepareTextGeometry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Render's `src/internal/surface-graphics/createSurfaceGraphicText.ts` states the caller's need: the flat ink of one text layer in its box, in metres. `src/internal/typography-layout/buildTextGeometry.ts` supplies `triangulateRegion` to `shapeText` and places the ink at z = 0 with positive Z normals. It returns a partial tessellation beside the findings, or null if no triangle is left. The caller moves the vertices onto its face and maps the findings to its layer.

The operation reads a font, a text, a size, a tolerance and a box, and never a face, a prop or a shot. Raised lettering reaches the same `shapeText` with another form for its regions. The only thresholds are the positive dimensions and the authored tolerance. The public ink case builds L, O, LO and crossing bars and compares LZ with L beside the finding for Z.

The source settles this answer. The cases of Geometry and Render have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only the front is triangulated. Raised lettering of the same text also makes backs and side walls. No mass reader consumes either mesh.
- Shape construction: Applied. Each distinct glyph is triangulated once per region. The O case compares the triangle area with the outer area minus the hole. The crossing bars must join into twelve corners and 0.11 square metres.
- Spatial queries: Applied. `glyphNeighbours` filters candidates before winding is decided. `buildTextGeometry` only offsets vertices and indices.
- Coupling: Applied. Wrapping and the choice of a fallback font fix each placement before any ink is formed. A failed part prevents a partial letter and leaves the other letters.
- Numerical decisions: Reviewed. The public case checks positive triangles and identical buffers on repetition.
- Approximation: Applied. `flattenQuadratic` works in metres before the translation. For a control magnitude M and a placement magnitude P, rounding adds at most 32 ε M + 2 ε P + 32 minimum subnormal units per coordinate, assuming representable sums. The Bernstein weights sum to one, so a point of a chord errs by no more than its worse endpoint.

A text of N letters with D distinct ones needs D triangulations, against N when each occurrence is formed alone.

`src/internal/typography-layout/buildTextGeometry.test.ts` evaluates the arcs of O, + and Ö by their own polynomials. "%s covers the places its outlines wind around once and no other" detects a filled hole, a gap or an overlap of triangles. "the boundary of %s stays within the tolerance of its arcs in both directions" detects a chord past the tolerance or a missing part of the outline at 4 millimetres. In `buildRaisedLettering.test.ts`, the case of distinct letters also bounds the outline reads of flat text by 3 at 5 and 10 letters, and the case of findings compares their order and the letters that stay.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Within one call `shapeText` indexes each font once and forms each distinct glyph once, whether it succeeds or fails. It keeps the boundaries of a glyph only where a large offset needs a check of its rounding. Nothing survives the call.

Render's `src/internal/surface-graphics/shareText.ts` keeps results for the preparation of one shot's graphics. Its key holds every input that this operation reads: the fonts by identity, the text, size, tolerance, box, alignment and line height. Keys of a graphic that differ in colour, emission or the place of the box therefore ask for no geometry again. Before, K such keys built the same text K times. A change of any input gives another key, and a new preparation starts empty. `createSurfaceGraphicText.ts` only reads the shared result and copies it into its own buffers.

The public repetition case changes L to O and back at 8 and 16 placements and expects one contour read for a repeated glyph. Render's `src/internal/surface-graphics/shareText.test.ts` allows one contour read for 4 and 8 layers that differ in colour and place, which separate layers exceed, and compares every layer with one set alone. "each input of a text gives its own geometry, and a stated default is no other input" detects a key that leaves an input out.

The source settles this answer. The cases have not run on it, and independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.flattenQuadratic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/flattenQuadratic.ts` turns three planar control points and a positive tolerance into a polyline with the supplied endpoints. `regionsOfGlyph` needs it for every segment of a glyph and drops the last point, which starts the next segment. Through `shapeText` it serves both flat text, which Render draws, and raised letters. The operation knows neither glyphs nor fonts. Its step count follows from the second difference of the arc and the tolerance, and its rounding allowance from the largest coordinate. The public chord case covers an arc of 13 chords, a straight segment, three scales and a zero tolerance.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only interior samples are evaluated. For n chords this gives n − 1 polynomial evaluations, against n + 1 if both known endpoints were evaluated again.
- Shape construction: Applied. With D = start − 2 control + end, the deviation from linear interpolation on an interval of length h is D times the product of the two signed parameter distances to its ends. Its norm peaks at |D| h² / 4.
- Spatial queries: Not applicable. The arc itself gives the bound, so no point search decides the subdivision.
- Coupling: Applied. All intervals share D. The smallest uniform count that meets the bound is the ceiling of the square root of |D| divided by four times the tolerance, and at least one.
- Numerical decisions: Applied. The second difference uses two differences from the control. A power of two rescales coordinates near overflow. More than 2³² − 2 chords exceed the longest array and raise a range error.
- Approximation: Applied. The fast path compares the proposed count and its predecessor with an allowance of 32 ε times the largest coordinate plus 32 minimum subnormal units, which covers the two differences, the sum, the norm and the division. An ambiguous count or an extreme coordinate uses the exact dyadic grid. For bend squared S and tolerance T in grid units, the greatest failing count for S > 0 is the integer fourth root of floor((S − 1) / (16 T²)). That path evaluates each Bernstein numerator as an integer and rounds its quotient once.

The public case samples the 13 chords and measures every midpoint at scales 0.0001, 1 and 10000. `src/internal/typography-layout/flattenQuadratic.test.ts` controls the count and the samples in whole numbers:

- "whole arcs take the least count, and every sample leaves the chord error its room" finds the least count by a linear search and checks each sample on a grid of 2⁻⁷⁰. It detects a chord too many, a chord too few and a sample that rounding moves past the tolerance. Halving until the bound holds needs more chords on the same arcs.
- "a bend one spacing past a threshold takes another chord" detects a rounded decision at 16 ± one spacing.
- "a sample that rounding moves takes another chord when the bend uses the tolerance up" detects a sample at 2⁵³ whose rounding is left out.
- "coordinates at the top of the range keep their count and samples" detects an overflow.
- "a count past the longest array and a control past the range are refused" detects a missing range error.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each arc computes one bend and shares it over its chords. The result depends on the three points and the tolerance alone, holds new endpoint tuples and is never retained, so an edit or an undo gives a fresh result. A search or a prepared index has nothing to hold. `shapeText` keeps the formed glyph for all its placements, so an arc is flattened once per distinct glyph of a text.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.breakTextLines

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/prepareTextLines.ts` splits a text at its forced breaks, finds the direction of each paragraph and cuts it where its writing allows a break. It then fills lines by a test of width that the caller supplies. With a test the operation returns the lines. Without one it returns the prepared breaks, which take any number of tests.

Render's `src/internal/surface-graphics/createSystemText.ts` breaks a text that the browser sets, with a test that measures the browser's font, and tries further widths when the text overflows its box. `layoutText` sets a decoded font instead and takes the same pieces from `cutTextPieces`, the same forced breaks from `FORCED_LINE_BREAK` and the same line ends from `LINE_END_SPACES`. The rules depend on Unicode properties of the characters, never on a caller. The public wrapping case expects a space break, a newline and a visible hyphen at a soft break.

The source settles this answer. The cases of Geometry and Render have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. In a paragraph of P pieces the first one starts a line and each of the other P − 1 pieces causes one call of the test. Each piece is trimmed once. Trimming the whole line at each piece would read up to P(P + 1) / 2 pieces. The test itself may still read a whole line.
- Shape construction: Not applicable. Only strings and directions result.
- Spatial queries: Not applicable to a text. Each grapheme gets one class, and one pass decides each boundary from the last character that is no space, the one before it and the two after the boundary. A run of points or slashes is read again only by a sign directly behind it, so the pass stays linear in the number of graphemes.
- Coupling: Applied. The direction and the legal breaks do not depend on the width, so they are found before any test. A piece that does not fit closes the line and starts the next one without a search.
- Numerical decisions: Reviewed. Character classes and the answer of the test decide each break. There is no sign or tolerance.
- Approximation: Reviewed. `cutTextPieces.ts` applies the rules of Unicode Standard Annex 14 in their order and names each rule beside its test. It classes characters by Unicode properties and listed code points instead of the class table of the annex. The lists of aksaras, hyphens and East Asian blocks follow the data files of Unicode 18, while the properties and graphemes come from the host. A percent or currency sign stays with its number behind points, slashes or one closing bracket. A line may end beside a quotation mark between East Asian characters, but not beside Hangul, because Korean breaks at spaces. A hyphen that opens a word stays with it, a hyphen after a Hebrew letter stays with what follows unless that is Hebrew, and the letters of an aksara stay together. Small kana never start a line, a tab counts as a space, and writings without spaces are cut by the word segmenter of the host. The rule for contingent breaks is left out.

`src/internal/typography-layout/breakTextLines.test.ts` holds one row for each of these rules, named by its number in the annex, with pieces read off the annex. A row detects a break that its rule forbids or a lost one that it allows: quotation marks, hyphens, aksaras, dashes, ellipses, signs behind brackets, small kana and zero width spaces. "lines of words agree with a greedy fill, and prepared breaks agree at every width" detects a line filled too far or too little. "each piece is trimmed once, where trimming the line at each piece reads a square" bounds the characters read by four times the text at 64 and 128 words, which trimming whole lines exceeds.

This answer claims the listed rules and not conformance with the test file of the annex, whose classes come from the host.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The breaks and directions of a text are found once per preparation, and the word segmenter runs at most once per paragraph, only where two dictionary characters meet. Each test of a width then only joins prepared pieces. Render's `fitTextLines.ts` tries W widths for a text that overflows its box, which now needs one search for breaks against W before. Render's `shareText.ts` keeps the prepared breaks by the text for the preparation of one shot's graphics, so keys that show the same text in another colour search no more either.

The preparation reads the text alone, so a change of width, font or colour leaves it valid and another text gets its own. The answers of the test are not kept, since the caller may change what it measures. Only constant patterns and the two segmenters outlive a call. An undo in a new preparation is a fresh calculation.

"one search for breaks serves every width, where separate calls need one each" in `src/internal/typography-layout/breakTextLines.test.ts` counts one search at 8 and 16 widths and compares the lines with separate calls. "a text is searched for its breaks once for all keys and widths" in Render's `shareText.test.ts` does the same for three keys at 2 and 4 widths. The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.needsShaping

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Render has two ways to draw a text: outlines of a decoded font, one glyph per code point, or a picture that the browser sets. `src/internal/typography-layout/needsShaping.ts` answers which one the letters allow. Render's `src/internal/surface-graphics/prepare.ts` uses the answer to hand the needed fonts to the browser, and `surfaceGraphicTextMesh.ts` uses it to choose the way. `layoutText` tells its caller when it sets such a text all the same.

The answer follows from Unicode alone: letters in the blocks reserved for writing from right to left, two further scripts whose letters join, and marks that remain after composition. `src/typography/AutoMovieGeometryTypography.test.ts` distinguishes Arabic, Hebrew, Mongolian and a separate accent from Latin, a composed accent and Korean.

The source settles this answer. Render's cases have not run on it, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A text of ASCII characters ends before composition. Any other text ends at the first character that decides. The public case requires no normalization for 64 and 128 ASCII letters.
- Shape construction: Not applicable. No glyph or outline is needed to classify a text.
- Spatial queries: Not applicable. Membership depends on Unicode properties.
- Coupling: Applied. `composeMarks` joins marks and Korean syllable parts before the test for remaining marks. `layoutText` hands over its composed text, so the test and the glyph lookup see the same code points.
- Numerical decisions: Not applicable. Ordered patterns classify characters. A default ignorable mark alone does not need shaping. `RIGHT_TO_LEFT.ts` takes letters by the blocks that Unicode reserves for such scripts, so a new script in those blocks needs no edit.
- Approximation: Reviewed. The answer chooses a way to draw. It estimates no width and does not replace a shaping engine.

`src/internal/typography-layout/needsShaping.test.ts` lists scripts by the Unicode Standard and not by the patterns of the source. "a letter of %s needs shaping" holds 13 scripts whose letters join and 10 others that run from right to left, and detects a script that the ranges leave out. "a letter of %s needs none" holds 9 scripts and detects a range that is too wide. "ASCII is never composed, and text composed before is not composed again" counts no character read for ASCII and one reading of a composed text, against one and two without the two savings.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only constant patterns outlive a call, and the answer depends on the text alone. `layoutText` passes the text it has already composed, so one layout composes a text once instead of twice. Render asks for the answer in two places. `shareText.ts` now keeps it by the text for one preparation, so both places and all keys that show the text need one classification. A changed text is another entry, and an undo in a new preparation is a fresh calculation.

"a text is classified once, whichever the answer is" in Render's `shareText.test.ts` asks four times for two texts and expects two classifications. The source settles this answer. The case has not run, and independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.layoutText

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/layoutText.ts` sets a text in a box of metres with the metrics of a font and its fallbacks. `shapeText` places the glyphs of flat and raised text by it, and Render draws the flat text through `prepareTextGeometry`. The operation reads no contour, face or prop. Text past the box is set and told, an unmapped character is left out and told, and only a size, box or alignment without meaning gives no layout. The allowance for the width of a line follows from the rounding of its sum, and the one for the height from the ten operations that form it.

The public advances case covers kerning, fallback scales, alignment, baselines and overflow.

The source settles this answer. The case has not run since the line-break rules changed, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Layout reads no contour. It indexes fonts only after the dimensions are valid, so an invalid one costs no index, against one per font if they were indexed first.
- Shape construction: Not applicable. Glyph positions and line widths are the result. Only flat and raised text ask for shapes.
- Spatial queries: Not applicable. `appendText` takes the first font that maps a character, in the authored order, and uses that lookup for the advance too.
- Coupling: Applied. `cutTextPieces` supplies the legal breaks. A line keeps its last glyph for kerning, and a piece that does not fit takes the line back to its last end without copying it. A piece that ends in a soft hyphen is measured with the hyphen it would draw. `layoutText.test.ts` checks that A-A stays within 1.4 metres with its kerning across the pieces.
- Numerical decisions: Applied. A glyph adds one advance and one kerning. Each is at most twice the largest partial width W and is rounded twice on scaling and once on adding, each by half of machine epsilon ε, so one glyph errs by at most 5 ε W. `fitsRoom` allows that for each glyph and one more for the comparison, with the larger of W and the box width.
- Approximation: Reviewed. The metrics of the font are used as they are. The line pitch uses the ascender, descender and gap of the first font. The hyphen at a soft break uses the font and scale chosen for it.

A piece is set once, and once more if it moves to the next line, so a paragraph of C characters needs at most 2C advances, besides one visible hyphen per soft break. Only a last line that ends in a space no line breaks at, such as a no-break space, is set once more to measure it without that space. Setting the whole line again at each piece needs a number that grows with the square of the pieces on a line.
`src/internal/typography-layout/layoutText.test.ts` compares this with a layout that measures each whole candidate line in whole font units:

- "lines, places and ordered findings agree in boxes of whole units" detects a wrong break, place, width or order of findings in 300 texts, many of whose lines end at the edge of the box.
- "a line reads each advance twice at most, where measuring whole candidates reads more" bounds the reads by 2C at 10 and 20 pieces, which the other layout exceeds.
- "a line as wide as its box fits, also when its kerning takes back a wider sum" detects a missing or too wide allowance for rounding.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`fontFaces` indexes the glyphs and kerning pairs of each font once per call. A later character finds both through these maps, against a search of the glyph list for each one. `shapeText` receives the same maps, so a text geometry does not index its fonts again. `layoutText.test.ts` expects one read of the glyph list for a whole text geometry. The composed text serves the shaping test and the layout. Every candidate extends the one line in place.

All maps and lines belong to the call. An edit of the font, text, size or box, and its undo, is a fresh calculation from the given inputs.

The source settles this answer. The case has not run since the line-break rules changed, and independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.regionsOfGlyph

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/typography-layout/regionsOfGlyph.ts` bounds the ink of one glyph by the nonzero rule of font outlines. `shapeText` asks for it per distinct glyph and hands the regions to a triangulation for flat text or to an extrusion for raised letters. Render draws the flat ones. The operation reads contours, a scale and a tolerance. Collinear contours are dropped, and contours that cross or touch go through `boundCoveredRegions` with their winding. No rule names a letter or a font, and the allowance for rounding follows from the largest coordinate.

The public outline case covers holes, overlaps, repeated and cancelling contours, collapse and a nonpositive tolerance.

The source settles this answer. No case shows the finding of a planar join that fails, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each arc contributes all but its last point without a copy. Only planar regions result, with no triangles, extrusion or mass.
- Shape construction: Applied. A simple contour bounds ink where the winding passes to or from zero. Among the outer contours around a hole, the one with the most contours around itself owns the hole. Boundaries that do not meet make these containers a chain.
- Spatial queries: Applied. `glyphNeighbours.ts` computes each box once and sweeps them along one axis. The sweep uses three times the greatest rounding allowance of a contour before `ringsMeet` uses the allowance of the pair. Containment requires that one box includes the other. `glyphNeighbours.test.ts` expects 4N coordinate reads for N separate squares, against 4N(N − 1) when both boxes are rebuilt for each pair. Overlapping boxes can still need a quadratic number of tests.
- Coupling: Applied. Each candidate needs at most one `placeInRing` decision. The shortened lists serve both the winding and the search for the owner of a hole.
- Numerical decisions: Applied. `orient2d` rejects collinear contours and gives the turn at the leftmost, then lowest corner of a simple contour. That corner is convex, so no area that can underflow or overflow is compared. `upperSum` rounds the allowance and each extended upper coordinate outward. The allowance of a pair grows with the largest coordinate, so a dropped box cannot hide a contact.
- Approximation: Applied. The chord budget applies to the scaled arcs. Crossing outlines use the full planar join. A chord bound alone does not certify the topology of branches that approach each other within that budget.

`src/internal/typography-layout/regionsOfGlyph.test.ts` adds the windings of whole boxes cell by cell and compares the sum with the regions:

- "boxes that cross, touch, repeat or have no area cover the cells they wind around" detects lost, doubled or wrongly filled ink of the planar join in 300 sets, contacts and empty contours included.
- "boxes inside each other cover the cells they wind around, in any order" detects a hole given to the wrong contour, for every winding of five boxes.
- "a corner one spacing off a line keeps its ink, and one on it has none" detects a rounded sign.
- "a contour too large for the tolerance leaves out the glyph and is told" detects a lost or repeated finding.

The case of `glyphNeighbours.test.ts` also bounds both contours of each pair anew and exceeds the 4N reads.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The boxes of the contours are made once per call and serve both the sweep and `ringsMeet`. The lists of containers serve the winding and then the holes. Contours that cross leave that path at the first contact and use the planar join once. Nothing is retained, so an edit or an undo gives a fresh result. `shapeText` keeps the regions formed from a glyph for all its placements in one text and hands every placement the same form.

The source settles this answer. Independent review and CI are still due.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.validateFontSources

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Film's `src/internal/reader/fontFindings.ts` needs to know which fonts of a shot a production may use. `surfaceGraphics.ts` asks for it when a shot is prepared for display. `src/internal/typography-layout/validateFontSources.ts` appends one finding per violation in the order of the fonts, with a repeated ID before the other findings of its record. Film maps each path to the field of the shot and adds the finding for a blank ID, which this function does not refuse.

The production ID and the asset records come from the `ledger` that the author declares on `IAutoMovieSequence`. The function never derives either. An empty list means that no file is recorded, so every font file is refused. Without a ledger the licence and use cannot be known, and Film gives one warning. A shot prepared alone has no sequence and gets the same warning.

This function reads no file. In a film, Render asks the page server for a font file with the digest of its record. The server admits only a path and digest that the asset records of the project declare, reads the file and compares its bytes with that digest. A file without a record is not read, and its text is drawn in the font of the system with a finding.

The checks are those of the record types: base64, digest, origin, path, licence, typed use and, on a record that carries one, the eligibility decision. None names a font or a production. The public ledger case specifies the paths and reasons for bad data, digest, origin, a repeated ID and a missing asset.

`src/internal/model-validation/findRefusedEligibility.ts` judges a decision for this function and for the texture admission of `checkAsset.ts`, so both refuse the same record. It refuses a decision made on other bytes, and an acquisition, adaptation of a processed file or output of the ledger's production that is not permitted. `findRefusedEligibility.test.ts` specifies these cases.

Film's `src/internal/reader/fontFindings.test.ts` lists the ordered findings of eight fonts by field, and separates unknown records from an empty list. Render's `src/internal/surface-graphics/createProjectAssetReader.test.ts` expects no request for a file without a record. Host's `src/internal/page/createAssetPlugin.test.ts` asks the route for undeclared paths, other digests and changed bytes.

The source settles this answer. The cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The first font file with a ledger starts the index of paths. Empty lists and embedded fonts read no path of the ledger, against A when all A records are indexed first. The records are read from the last one back until the path is found, so the last record of a path wins. No font file is decoded.
- Shape construction: Not applicable. Syntax, licence and use do not depend on glyph shapes.
- Spatial queries: Not applicable. Exact paths select records.
- Coupling: Applied. A missing record ends only the licence and use checks of that font. A present record can give both findings.
- Numerical decisions: Reviewed. `isPaddedBase64`, the digest pattern and the trimmed origin decide embedded data. A use matches by production, kind and font ID. There is no tolerance or sign.
- Approximation: Reviewed. IDs and paths are compared literally. Shortening the data shown in a finding does not shorten the data that is checked.

`src/internal/typography-layout/validateFontSources.test.ts` compares it with a direct search. "ordered findings agree with a direct search of the same records" detects a wrong record, cause or order in 500 lists with repeated IDs and paths and with missing records, licences and uses. "fonts that share a file read each of its uses once, where separate searches read a triangle" bounds the reads by N at 8 and 16 fonts, against N(N + 1) / 2. "a list without font files reads no record, and one font file reads back to its own" detects an index that is built whole or without need.

The source settles this answer. The new cases have not run, and independent review and CI are still due.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The set of IDs and the map of paths belong to one call. Each path of the ledger is read at most once. For N IDs that use one file with N uses in the same order, the search resumes at the first unread use, which needs N visits against N(N + 1) / 2 for separate searches. The public 8 and 16 source cases count path reads and lookups.

Film's `src/internal/reader/shareFontFindings.ts` keeps the findings of each font list for one preparation of a production. `prepareProduction.ts` creates it with the ledger of the sequence, so a shot that plays several times has its fonts checked once. Before, each play checked them again. The ledger is fixed for that preparation and a list is known by identity, so an edit of the ledger or of a shot starts a new preparation and reads its fonts again. `surfaceGraphics.ts` copies the shared findings before it adds its own.

Film's `src/internal/reader/shareFontFindings.test.ts` reads each record at most once for 4 and 8 plays of a shot, which a check per play exceeds. It also edits the ledger and puts it back, and detects a play that adds its own findings to the shared ones.

The source settles this answer. The cases have not run, and independent review and CI are still due.

- satisfied: true
