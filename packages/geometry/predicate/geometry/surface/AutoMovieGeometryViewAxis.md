# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.horizontal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`horizontal`, `straight`, `AutoMovieGeometrySolidVector`, `AutoMovieGeometryViewAxisJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`horizontal`, `straight`) was read in full. Method: straight axis at `[0, 0, 0]` with `u = [1, 0, 0]`, `v = [0, 0, 1]` and station normal `v x u = [0, 1, 0]`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.jointed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jointed`, `AutoMovieGeometryViewJointedPath.{prepare,create}`, `AutoMovieGeometryAxisDirection.{project,unit}`, `hypotBinary64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jointed`, `AutoMovieGeometryViewJointedPath.{prepare,create}`, `AutoMovieGeometryAxisDirection`) was read in full. Method: prepares the jointed path (`prepare`), projects `up` orthogonal to the first segment with relative normal conditioning `> 1e-9` (refusing zero, parallel or non-finite `up`), and builds the C2 quintic-smoothstep Rodrigues frame evaluator (`create`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across scales `0.1`, `1`, `10` plus parallel and `NaN` `up` refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.level

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`level`, `AutoMovieGeometryNaturalSpline.{create,evaluate,derivative}`, `AutoMovieGeometryViewAxisJet.{fixed,parameter}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`level`, `AutoMovieGeometryNaturalSpline`) was read in full. Method: horizontal level planes (`u = +X`, `v = +Z`) whose origins `(x(s), s, z(s))` and first/second derivatives follow natural cubic splines (`createNaturalSpline`, `1/6` cubic coefficient). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.minimal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`minimal`, `AutoMovieGeometryNaturalSpline.create`, `readNaturalSplineValue`, `readNaturalSplineDerivative`, `locateSpan`, `projectUnitDirection`, `AutoMovieGeometryAxisDirection`, `AutoMovieGeometryViewAxisJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`minimal`, `projectUnitDirection`, `AutoMovieGeometryAxisDirection.reflect`) was read in full. Method: natural cubic spline centerline with Wang, Juttler, Zheng and Liu (ACM TOG 27(1), 2008) double-reflection rotation-minimizing frame transport at positive finite `step` and analytic RMF jet differentiation (`u' = -(u . t') t`); throws on nonpositive or non-finite `step`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across scales `0.1`, `1`, `10` plus `NaN` `step` refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`normal`, `normal`, `cross`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `normal` (src/geometry/surface/AutoMovieGeometryViewAxis.ts:154) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normal`, `normal`, `cross`) was read in full. Method: the cross product of the frame's axes. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across multiple frame orientations.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.runs

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`runs`, `AutoMovieGeometryViewJointedPath.prepare`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`runs`, `AutoMovieGeometryViewJointedPath.prepare`) was read in full. Method: maps each prepared segment's setback-trimmed straight span `[from, to]` to its cumulative arclength station range `[start, end]`, returning structured refusal diagnostics from `prepare` on invalid centres or halves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across scales `0.1`, `1`, `10` plus `< 2` centres and `NaN` half-length refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.straight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`straight`, `AutoMovieGeometrySolidVector.{add,scale,cross}`, `AutoMovieGeometryViewAxisJet.{fixed,parameter}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`straight`, `AutoMovieGeometrySolidVector`, `AutoMovieGeometryViewAxisJet`) was read in full. Method: translates `origin` linearly along `w = v x u` with constant orthonormal basis `(u, v)` and exact zero-curvature frame jet. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewAxis.test.ts across scales `0.1`, `1`, `10` and non-default axes.

- satisfied: true
