# src/geometry/loft/AutoMovieGeometryLoftViewFullSource.ts#AutoMovieGeometryLoftViewFullSource.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `createViewSource`, `prepareOriginalViewJet`, `prepareReliefJetStation`, `prepareReliefPointStation`, `point`, `readValues`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `createViewSource`, `prepareOriginalViewJet`, `prepareReliefJetStation`, `prepareReliefPointStation`, `point`, `readValues`) was read in full. Method: prepares the direct scalar view source (`createViewSource`), composes original world 2-jets (`prepareOriginalViewJet`) and optional reliefs (`prepareReliefJetStation`), and caches station readers in an LRU cache (`STATION_CACHE_LIMIT = 8`), returning explicit geometry refusal findings for non-direct (`girth`) fullness or invalid outlines.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across unrelated scales (`0.5`, `3`) for direct shoulder sources and refusal on girth fullness.

- satisfied: true
