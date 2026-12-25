# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.fractal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fractal`, `centred`, `octaves`, `space`, `stretched`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fractal` (src/material/AutoMovieGeometryProceduralPattern.ts:22) is decided solely by its octave and optional stretch arguments and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fractal`, `centred`, `octaves`, `space`, `stretched`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Method: declarative AST builder centering multi-octave gradient noise via `0.5 + 0.5 * noise` in either identity coordinates or an orthonormal stretch frame (`proceduralFrame`, Manifold `weldDistance(1) = 1e-12`, scaled IEEE-754 `hypotBinary64`). No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryProceduralPattern.test.ts across isotropic and stretched axes (`+X`, `+Y`, `+Z`, `-5Z`, oblique `(3, -4, 12)`), stretch ratios `1/8/50`, and multiple scales, confirming determinism, lattice midpoint `0.5` and `[0, 1]` bounds.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.joints

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`joints`, `fractal`, `clamped`, `centred`, `octaves`, `space`, `stretched`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `joints` (src/material/AutoMovieGeometryProceduralPattern.ts:35) is decided solely by its fractal/share parameters and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`joints`, `fractal`, `clamped`, `centred`, `octaves`, `space`, `stretched`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`) was read in full. Method: declarative AST builder convexly combining clamped Worley cell-border difference `clamp(F2 - F1, 0, 1)` (Worley 1996) with weight `1 - share` and centered fractal noise on `layer + 1` with weight `share` (`0.5 + 0.5 * noise`, Manifold `weldDistance(1) = 1e-12`, scaled `hypotBinary64`). No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryProceduralPattern.test.ts and src/material/AutoMovieGeometryMaterial.test.ts across shares `0`, `0.25`, `0.5`, `1`, multiple scales, uncrowded cell midpoints and pure-noise parity (`share = 1` matches `fractal` on `layer + 1`).

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.rings

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rings`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`, `octaves`, `coordinate`, `space`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rings` (src/material/AutoMovieGeometryProceduralPattern.ts:60) is decided solely by its axis, amplitude, wander, fractal arguments and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rings`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`, `octaves`, `coordinate`, `space`) was read in full. Method: declarative AST builder mapping radial distance `hypot(across, normal)` in the orthonormal frame of `axis` plus noise perturbation `amplitude * fBm(p / wander)` through `0.5 - 0.5 * sin(2*pi*r + pi/2) = 0.5 * (1 - cos(2*pi*r))` (Manifold `weldDistance(1) = 1e-12`, scaled `hypotBinary64`). No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryProceduralPattern.test.ts and src/material/AutoMovieGeometryMaterial.test.ts across unrelated axes (`+X`, `+Y`, `+Z`, `-5Z`, oblique `(3, -4, 12)`), scales `0.005..4`, zero and nonzero perturbation amplitudes, verifying axial zeros, half-ring peaks `1`, full-ring valleys `0`, and ring counts.

- satisfied: true

# src/material/AutoMovieGeometryProceduralPattern.ts#AutoMovieGeometryProceduralPattern.weave

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`weave`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`, `coordinate`, `constant`, `product`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `weave` (src/material/AutoMovieGeometryProceduralPattern.ts:105) is decided solely by its axis, jitter, layer arguments and stated mathematical constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`weave`, `proceduralFrame`, `unit`, `cross`, `weldDistance`, `hypotBinary64`, `coordinate`, `constant`, `product`) was read in full. Method: declarative AST builder for an orthogonal plain-weave maximum of two squared-sine thread profiles `sin^2(pi * frac(pos))` modulated by alternating parity `1 - 2*floor(pos) + 4*floor(0.5*floor(pos)) in {-1, +1}` and per-thread uniform jitter in `[1 - jitter, 1]` over the orthonormal frame of `axis` (Manifold `weldDistance(1) = 1e-12`, scaled `hypotBinary64`). No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryProceduralPattern.test.ts and src/material/AutoMovieGeometryMaterial.test.ts across unrelated axes (`+X`, `+Y`, `+Z` fallback, `-5Z`, oblique `(3, -4, 12)`), scales `0.005..4`, and `jitter` `0`/`0.25`, confirming crossing corners `0`, crossing centres `1` (at `jitter = 0`), parity alternation, and `[0, 1]` bounds.

- satisfied: true
