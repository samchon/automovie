# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`describe`, `chooseMotionKeys`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `describe` (src/motion/AutoMovieGeometryMotionKeys.ts:14) is the serialized source text of `chooseMotionKeys`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`describe`, `chooseMotionKeys`) was read in full. Method: `Function.prototype.toString()` fingerprint of the Douglas-Peucker adaptive key chooser (`src/internal/motion-keys/chooseMotionKeys.ts`, citing Douglas & Peucker 1973; quarter probes `[1, 2, 3] / 4` and minimum sub-step bisection width `finest = 1 / 16` where a persistent discontinuity keeps a key on each side). No refusal is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/motion/AutoMovieGeometryMotionKeys.test.ts checking deterministic non-empty source description for `describe` and exercising `select` across held and curved motions at scales `1e-3`, `1` and `1e3`.

- satisfied: true
