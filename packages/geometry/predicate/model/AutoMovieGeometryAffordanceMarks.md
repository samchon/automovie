# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.color

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`color`, `AFFORDANCE_MARK_COLORS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `color` (src/model/AutoMovieGeometryAffordanceMarks.ts:33) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`color`, `AFFORDANCE_MARK_COLORS`) was read in full. Method: lookup table of three sRGB mark colours documented in `src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts` (Tableau 10 / Matplotlib categorical pink `#e377c2` and grey `#7f7f7f` plus near-black `#1a1a1a` for point sites).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/model/AutoMovieGeometryAffordanceMarks.test.ts across `undefined` (`site`), `"hinge"`, and `"slider"`, checking exact distinct sRGB hex values.

- satisfied: true

# src/model/AutoMovieGeometryAffordanceMarks.ts#AutoMovieGeometryAffordanceMarks.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `markAffordances`, `outlineAffordance`, `jointTraits`, `affordanceTravelRange`, `siteSurface`, `AFFORDANCE_MARK_COLORS`, `compose`, `preparePoint`, `rotateVector`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `of` (src/model/AutoMovieGeometryAffordanceMarks.ts:26) is decided solely by the path, affordance frames/surfaces, placement, bounds and stated colour/proportion constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `markAffordances`, `outlineAffordance`, `jointTraits`, `affordanceTravelRange`, `siteSurface`, `AFFORDANCE_MARK_COLORS`, `compose`, `preparePoint`, `rotateVector`, `hypotBinary64`) was read in full. Method: rigid-transform composition (`compose`, `preparePoint`, `rotateVector`) placing a `+Y` contact arrow scaled to `ARROW_SHARE = 0.2` of the bounding-box diagonal (`hypotBinary64`) plus joint-travel/arm/surface-outline segments/polylines (`outlineAffordance`) with Tableau 10 / Matplotlib categorical colours (`AFFORDANCE_MARK_COLORS`). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/model/AutoMovieGeometryAffordanceMarks.test.ts across empty affordances (returns `[]`) and unrelated site, hinge, and slider frames with distinct paths and mark kinds.

- satisfied: true
