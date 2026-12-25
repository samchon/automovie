# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.breakTextLines

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`breakTextLines`, `readTextDirection`, `cutPieces`, `mayBreak`, `kindOf`, `trimLine`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `breakTextLines` (src/typography/AutoMovieGeometryTypography.ts:76) is decided solely by the input string and `fits` predicate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`breakTextLines`, `readTextDirection`, `cutPieces`, `mayBreak`, `kindOf`, `trimLine`) was read in full. Method: Unicode Standard Annex #14 line breaking (rules LB4–LB8, LB11–LB18, LB21, LB25, LB28–LB31) with `Intl.Segmenter` grapheme/word boundaries, forced-break splitting and trailing-space/soft-hyphen trimming. Holds no numeric tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across Latin wrapping, forced newlines, soft hyphens, and CJK line-break rules.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.buildRaisedLettering

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`buildRaisedLettering`, `shapeText`, `layoutText`, `regionsOfGlyph`, `extrudePlanarRegion`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `buildRaisedLettering` (src/typography/AutoMovieGeometryTypography.ts:41) is decided solely by the text, decoded font, box, depth and stated layout/extrusion constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`buildRaisedLettering`, `shapeText`, `layoutText`, `regionsOfGlyph`, `extrudePlanarRegion`) was read in full. Method: UAX #14 text layout (`layoutText`), ISO/IEC 14496-22 nonzero-rule glyph region extraction (`regionsOfGlyph`) and watertight planar extrusion (`extrudePlanarRegion`), refusing non-finite or `<= 0` `depth` and reporting layout/glyph findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across raised lettering solids, determinism, findings on overflow/missing glyphs, and non-finite/non-positive depth refusal.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.flattenQuadratic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`flattenQuadratic`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `flattenQuadratic` (src/typography/AutoMovieGeometryTypography.ts:63) is decided solely by the three 2D Bezier control points and positive chord tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`flattenQuadratic`, `hypotBinary64`) was read in full. Method: uniform quadratic Bezier flattening using the exact second-difference bound `steps = max(1, ceil(sqrt(|P0 - 2 P1 + P2| / (4 * tolerance))))` (scaled `hypotBinary64`), refusing non-finite or `<= 0` tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts checking exact step count `13`, chord deviation bound across 1000 samples per step, and `NaN`/non-positive tolerance refusal.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.layoutText

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`layoutText`, `breakTextLines`, `needsShaping`, `composeMarks`, `fontFaces`, `codePointName`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `layoutText` (src/typography/AutoMovieGeometryTypography.ts:96) is decided solely by the text, font/fallbacks, size, alignment, line height and box dimensions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`layoutText`, `breakTextLines`, `needsShaping`, `composeMarks`, `fontFaces`, `codePointName`) was read in full. Method: UAX #15 NFC composition + UAX #14 line breaking with glyph advance/kerning accumulation, `4 * (n + 1) * Number.EPSILON` width rounding slack and `10 * Number.EPSILON` height rounding slack. Refuses non-finite or `<= 0` size/box/lineHeight or invalid align, and emits findings for shaping scripts, unmapped glyphs and box overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across alignments (`start`/`center`/`end`), kerning, wrapping, newlines, line heights, fallback CJK fonts, overflow/missing/RTL findings, and `NaN` size refusal.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.needsShaping

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`needsShaping`, `needsShaping`, `composeMarks`, `RIGHT_TO_LEFT`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `needsShaping` (src/typography/AutoMovieGeometryTypography.ts:88) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`needsShaping`, `needsShaping`, `composeMarks`, `RIGHT_TO_LEFT`) was read in full. Method: script and mark tests with Unicode properties and normalization form C, cited to Unicode Standard Annex #15. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across Arabic, Hebrew, Devanagari and non-composing marks (`true`) vs Latin, NFC-composable marks, CJK variation selectors and Hangul Jamo (`false`).

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.prepareTextGeometry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareTextGeometry`, `buildTextGeometry`, `shapeText`, `layoutText`, `regionsOfGlyph`, `triangulateRegion`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareTextGeometry` (src/typography/AutoMovieGeometryTypography.ts:52) is decided solely by the text, font, box and tessellation options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareTextGeometry`, `buildTextGeometry`, `shapeText`, `layoutText`, `regionsOfGlyph`, `triangulateRegion`) was read in full. Method: UAX #14 layout (`layoutText`), ISO/IEC 14496-22 nonzero-rule contour flattening/union (`regionsOfGlyph`) and constrained planar ear/sweep triangulation (`triangulateRegion`), producing `+Z` wound triangles and reporting layout/glyph findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across hollow (`O`), crossing (`+`), doubly wound and multi-letter (`LO`) glyphs checking exact areas, `+Z` winding and bitwise determinism.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.regionsOfGlyph

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`regionsOfGlyph`, `flattenQuadratic`, `planarRingCrossingFailure`, `ringsMeet`, `boundCoveredRegions`, `measurePlanarArea`, `placeInRing`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `regionsOfGlyph` (src/typography/AutoMovieGeometryTypography.ts:107) is decided solely by the glyph contours, scale and flattening tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`regionsOfGlyph`, `flattenQuadratic`, `planarRingCrossingFailure`, `ringsMeet`, `boundCoveredRegions`, `measurePlanarArea`, `placeInRing`) was read in full. Method: ISO/IEC 14496-22 TrueType nonzero winding rule over flattened quadratic contours, using exact rational arrangement boolean union (`boundCoveredRegions`) on intersecting/self-crossing contours and fast area/nesting assignment (`placeInRing`) on disjoint contours.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across disjoint outer+hole glyphs, crossing strokes (`+`), doubly wound contours and degenerate outlines.

- satisfied: true

# src/typography/AutoMovieGeometryTypography.ts#AutoMovieGeometryTypography.validateFontSources

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`validateFontSources`, `isPaddedBase64`, `SHA256_DIGEST_PATTERN`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `validateFontSources` (src/typography/AutoMovieGeometryTypography.ts:120) is decided solely by the font source list, path, collector and optional asset ledger.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`validateFontSources`, `isPaddedBase64`, `SHA256_DIGEST_PATTERN`) was read in full. Method: structural validation of unique font IDs, RFC 4648 padded base64 (`length % 4 === 0`, reporting up to `32`-char preview), `sha256:` 64-hex digest, nonblank origin, and ledger provenance/licence/consumer membership. No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/typography/AutoMovieGeometryTypography.test.ts across `undefined` sources, valid embedded/adopted sources, duplicate IDs, malformed base64/digest/origin and missing ledger assets.

- satisfied: true
