# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards centres and half-lengths to `src/internal/surface-frame/engineViewJointedPath.ts#prepare`, returning prepared finite segment lengths, unit directions and turns or an admission diagnostic. It owns shared jointed-path preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one prepared path record; segment/turn lengths and directions are derived once from declared centres/halves.
- Shape construction: The path record stores segment lengths, unit direction tangents, turn axes/half-lengths and cumulative arclength for later frame evaluation; no mesh is built.
- Spatial queries: Inapplicable; path-parameter construction.
- Coupling: Adjacent segment directions determine turn axes/angles and setbacks; broken separation/turn/cumulative arclength is returned as a finding.
- Numerical decisions: Binary64 vector norms/dots/crosses in `engineViewJointedPath.ts`; zero/degenerate turns handled per admission.
- Approximation: Exact preparation of the declared jointed path within binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned prepared path is an explicit immutable value reused by `create`/`runs`/`jointed`; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards first origin, direction, chart axis and prepared turns to `src/internal/surface-frame/engineViewJointedPath.ts#create`, returning an immutable `IAxis` evaluated from those inputs. It owns shared jointed-path axis construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable axis is requested; frame evaluation follows straight runs and quintic turns already prepared.
- Shape construction: Frame at a station advances origin along the path and rotates chart axes with each joint's rotation; no mesh is built.
- Spatial queries: Inapplicable; arclength-parametric frame lookup.
- Coupling: Initial origin/direction/first axis, turn records and station arclength are coupled in the frame law; straight runs follow segment tangents.
- Numerical decisions: Binary64 Rodrigues/quintic integration in `engineViewJointedPath.ts`.
- Approximation: The declared straight-run/quintic-turn path and minimal axis rotation are evaluated as defined; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned axis reuses the admitted turn records and computes frames on demand; state is owned by the explicit axis, no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`integrate` forwards starting tangent, a turn and length to `src/internal/surface-frame/engineViewJointedPath.ts#integrate`, returning the integral of the turn's tangent over an arclength from its start. It owns shared turn-integration in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One displacement vector over a turn prefix is requested; evaluation follows the turn's quintic smoothstep tangent law over `[0,length]`.
- Shape construction: Inapplicable; analytic integral of a direction path, no mesh constructed.
- Spatial queries: Inapplicable; one-dimensional integral.
- Coupling: Turn axis/angle/half-length and requested prefix length are coupled in the analytic integral formula.
- Numerical decisions: Binary64 analytic quintic integral in `engineViewJointedPath.ts`.
- Approximation: Exact algebraic integral of the declared quintic turn law in binary64; no numerical quadrature approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true
