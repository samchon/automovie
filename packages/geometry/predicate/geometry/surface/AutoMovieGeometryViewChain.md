# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `evaluate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/surface/AutoMovieGeometryViewChain.ts:154) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `evaluate`) was read in full. Method: rational quadratic Bezier conic form (`src/internal/conic/engineViewChain/evaluate.ts`, citing Farin and Hansford *The Essentials of CAGD* ch. 13), with endpoint weights 1 and positive middle weight `arc.weight > 0` stated to ensure a positive denominator on `[0, 1]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.jets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jets`, `compileChainField`, `locateCompiledArc`, `solveCompiledArcRay`, `crossJet`, `phaseJet`, `AD`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jets`, `compileChainField`, `solveCompiledArcRay`, `AD`) was read in full. Method: evaluates the rational quadratic conic `B(s, t)` (`8`-float packed arcs, `5`-float derivative rows) via forward-mode 2-variable jets (`AD`) and converts `(s, t)` partials to `(s, phi)` radius Hessian via the inverse function theorem; returns refusal diagnostics on faulted chains or `null` where phase speed vanishes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10` verifying primal radius and station derivative.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `chainEndpointCurvature`, `cross`, `atan2Binary64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `chainEndpointCurvature`, `cross`, `atan2Binary64`) was read in full. Method: rational quadratic conic chain construction (`@reference` Shene; Farin & Hansford ch. 13; `8`/`9`-float packed layout) solving tangent intersections, exact quadratic star-shaped phase advance `N x N' > 0`, and signed rational Bezier endpoint curvatures; returns fault diagnostics on invalid, non-finite/`NaN`, non-monotone or non-star-shaped inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10` plus `NaN` shoulder fault refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.primal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`primal`, `primal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `primal` (src/geometry/surface/AutoMovieGeometryViewChain.ts:81) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`primal`, `primal`) was read in full. Method: dropping the derivative entries of each jet. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `read`, `compileChainSection`, `solveChainRay`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `read`, `compileChainSection`, `solveChainRay`) was read in full. Method: computes Euclidean polar radius (`hypotBinary64`) of the ray intersection returned by `read` (`8`-float packed arc layout); throws for a faulted chain or unadmitted phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10` plus faulted-chain throw.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `compileChainSection`, `solveChainRay`, `locateCompiledArc`, `solveCompiledArcRay`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `compileChainSection`, `solveChainRay`, `solveCompiledArcRay`) was read in full. Method: IEEE-remainder `2*pi` phase reduction, binary-searched arc lookup over `8`-float packed arcs, and exact quadratic ray-conic root solve returning `{ index, t, point, sided }` or `null` for faulted chains or missed rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10` plus faulted-chain `null`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewChain.ts#AutoMovieGeometryViewChain.ringPoints

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ringPoints`, `compileChainSection`, `locateCompiledArc`, `solveCompiledArcRay`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ringPoints`, `compileChainSection`, `locateCompiledArc`, `solveCompiledArcRay`) was read in full. Method: monotone-cursor batch evaluation of ray-conic intersections over caller-supplied `(phases, cosines, sines)` into interleaved `(u, v)` output (`8`-float packed arcs); returns `false` on faulted sections, short buffers, non-finite inputs or missed rays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewChain.test.ts across scales `0.1`, `1`, `10` plus `NaN` phase refusal.

- satisfied: true
