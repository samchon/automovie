# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareFirstContaining

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareFirstContaining`, `prepareFirstAfter`, `prepareFirstAtOrAfter`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareFirstContaining` (src/math/optimization/AutoMovieGeometryKeyframeSearch.ts:42) is decided solely by the interval list and query time `t`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareFirstContaining`, `prepareFirstAfter`, `prepareFirstAtOrAfter`) was read in full. Method: elementary-interval segment tree over sorted distinct endpoints (de Berg et al. 2008, section 10.3; `intervaltree` stabbing query returning minimum priority index, with binary-search fast path for sorted disjoint intervals and `undefined` outside bounds or on `NaN`). Holds no constant above 2 and no tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts across empty, single, touching disjoint, overlapping priority-ordered and inverted intervals plus out-of-range and `NaN` queries returning `undefined`.

- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegment

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSegment`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSegment` (src/math/optimization/AutoMovieGeometryKeyframeSearch.ts:59) is decided solely by `length`, `timeAt`, `exactKey`, `t` and optional `hint`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSegment`) was read in full. Method: hinted local two-step scan with binary search fallback (`three.js` `Interpolant.evaluate` and `SciPy` `_ppoly.pyx` caller-owned hint), clamping out-of-range times to `[0, length - 2]` and honoring `"previous"`/`"next"` tie rules. Holds no constant above 2 and no tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts across 2-key, irregular and 200-key clocks, both `"previous"`/`"next"` tie rules, out-of-range clamping, and hinted forward/reverse/random seeks.

- satisfied: true

# src/math/optimization/AutoMovieGeometryKeyframeSearch.ts#AutoMovieGeometryKeyframeSearch.prepareSegmentSweep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSegmentSweep`, `prepareSegment`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSegmentSweep` (src/math/optimization/AutoMovieGeometryKeyframeSearch.ts:74) is decided solely by `length`, `timeAt`, `exactKey` and query time `t`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSegmentSweep`, `prepareSegment`) was read in full. Method: cached-interval sweep backed by `prepareSegment` (`three.js` `Interpolant.evaluate` cached bounds with `-Infinity`/`+Infinity` outer clamping), guaranteeing agreement with `prepareSegment` in `O(log n)` worst case. Holds no constant above 2 and no tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryKeyframeSearch.test.ts across forward, reverse and random seeks on negative-to-positive clocks under both `"previous"` and `"next"` tie rules.

- satisfied: true
