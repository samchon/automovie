# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.of

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`of` turns the sites and joints of a model into headless inspection records through `src/internal/affordance-marks/markAffordances.ts`. The archetype subject reader and the website gallery ask for them, and whoever draws them decides how they look. It reads frames, extents and a box and holds no rule for one model.

`src/model/AutoMovieGeometryAffordanceMarks.test.ts#of builds marks across unrelated site, hinge, and slider frames and returns empty when none exist` uses three unrelated frames. It would fail if a kind lost its mark or an empty list gave one. `src/internal/affordance-marks/markAffordances.test.ts#an arrow leaves the contact the way it faces, in the placed model` would fail if the placement were left out.

The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An empty list returns before the placement or the box is read. Each entry gives one arrow, and an outline only where it has an extent. No shape is built and no mass is summed.
- Shape construction: Reviewed and applied. An outline is mapped from the few corners that `src/internal/affordance-marks/outlineAffordance.ts` states, without a mesh. The arrow is the local `+Y` axis times a fifth of the diagonal of the box.
- Spatial queries: Reviewed and inapplicable. Every frame is read once in its given order, and nothing is searched or left out.
- Coupling: Reviewed and applied. One rotation matrix per entry serves its arrow and all corners of its outline.
- Numerical decisions: Reviewed and applied. No sign is decided. An axis whose corners stand the wrong way round adds nothing, so an empty box gives an arrow of length 0. A box wider than half the greatest number is measured from quarter coordinates, which keeps its diagonal representable. A length that still exceeds the range gives 0.
- Approximation: Reviewed and inapplicable to the marks, which are mapped directly. A round site is stated by a polygon whose sides miss the circle by up to 0.9 percent of its radius.

`src/internal/affordance-marks/markAffordances.test.ts#a ring and a ship have arrows of one share of their size, a model of nothing none`, `#a stated surface is drawn where it lies and a width and depth round the origin`, `#a slider's line runs over both ways it travels`, `#every corner of a wheel's rim lies on it` and `#a site without a size gives the arrow alone` compare lengths and corners with values worked out in the case. `#AutoMovieGeometryAffordanceMarks.of handles extreme/non-finite bounds, reads placement once for N vs 2N affordances, and color maps kinds` covers opposite greatest coordinates and boxes without end.

Case still due: a placement and a site turned about different axes at once, with every corner compared with separately composed frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The placement is prepared once per request and the matrix once per entry, so N entries with V corners each take one placement read, N matrices and N times V mapped corners. Nothing is kept between requests, and there is no index to refit. The case on N and 2N affordances counts the placement reads and would fail if they grew with the entries.

Case still due: a comparison of the marks after an extent is changed and changed back with those of a fresh request.

- satisfied: true

# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.color

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`color` gives the stored colour of a kind from `src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts`, the same table from which `markAffordances.ts` colours its marks. A legend can so name a colour without drawing a mark. An absent kind means a site. The table holds one colour per kind and no rule for a model.

`src/model/AutoMovieGeometryAffordanceMarks.test.ts#color returns distinct sRGB colours for site, hinge, and slider marks` would fail if two kinds shared a colour or one changed. The gallery of the website shows the colour in its legend through `website/src/gallery/package/GalleryArchetype.ts`. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One lookup by key gives the answer. No frame, box, shape or mass is read.
- Shape construction: Reviewed and inapplicable. No surface is made.
- Spatial queries: Reviewed and inapplicable. The kind is declared, not found.
- Coupling: Reviewed and inapplicable. The answer depends on the kind alone.
- Numerical decisions: Reviewed and inapplicable. The value is a stored integer and is compared exactly.
- Approximation: Reviewed and inapplicable. No colour is converted or mixed.

The case names the three stored integers. Case still due: the colours on the emitted marks of every kind, compared with the same table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The table is constant data of the module and holds no result of a request, so there is nothing to prepare or to discard. K questions take K lookups. The marks read the same table, which leaves no second list to keep in step.

- satisfied: true
