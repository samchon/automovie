# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.update

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.update` is the reusable spine transport's compilation contract implemented under `src/internal/sweep-form`. It compiles the path and optional frame table from the current writable `points`/`normal`/`start`/`end` buffers. It owns reusable sweep transport compilation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests recompilation after editing control arrays; the transport processes the fixed `count` controls once and throws when all controls coincide.
- Shape construction: Inapplicable to a surface shape; the spline/transport tables and optional frame table are rebuilt from authored controls.
- Spatial queries: Inapplicable; spine parameterization rather than spatial search.
- Coupling: Control buffers, start/end direction sentinels (all-zero uses spline end derivative), normal seed and frame table are coupled during compilation.
- Numerical decisions: Deterministic binary64 spline/transport compilation; degenerate all-coincident controls throw.
- Approximation: Transport compilation follows the declared spline law; frame table twist behavior is documented by `frame`.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The transport object is explicitly reusable: buffer edits are followed by `update`, which replaces compiled internal tables; no global/hidden cache on inputs is used.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.updateChecked

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.updateChecked` is the checked compilation contract for the sweep transport; it compiles current controls and reports turns-back/falling-together and normal-induced first-axis failures as findings instead of throwing, failing only when all controls lie in one place. It owns checked sweep compilation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests compilation plus structured findings; one compile pass over controls checks cusps/collapses and degenerate normal projection.
- Shape construction: Inapplicable; spline/transport tables are recompiled from writable controls.
- Spatial queries: Inapplicable; parametric spline compilation.
- Coupling: Control buffers, normal seed and start/end directions are coupled into findings; only all-coincident controls produce a hard failure result.
- Numerical decisions: Deterministic binary64 checks for vanishing/turning-back derivatives and normal projection; findings returned via `IAutoMovieResult`.
- Approximation: Findings expose conditions instead of silently smoothing them; compilation follows the declared spline law.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Recompiles the same reusable transport state in place from the caller's buffers; no cache persists outside the transport object.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.length

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.length` returns the current control-polygon length in metres used to scale the normalized chord coordinate. It owns transport chord-length reporting in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the control-polygon length is requested; one sum over adjacent control edges on the compiled/current transport.
- Shape construction: Inapplicable; no shape construction.
- Spatial queries: Inapplicable; direct control-length sum.
- Coupling: The length is coupled to the transport's fixed control buffer and updated after edits/compilation.
- Numerical decisions: Binary64 segment lengths summed in metres.
- Approximation: Exact control-polygon length used for chord normalization; no spline approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reads the transport's current compiled/control state without rebuilding; no global cache.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.point

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.point` writes three model-metre spine point scalars at clamped chord `u` into the caller's destination starting at scalar `at`. It owns packed spine point queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Three point scalars are requested; `u` is clamped to `[0,1]` and one spine evaluation is performed.
- Shape construction: Inapplicable; reads the compiled spine curve.
- Spatial queries: Inapplicable; parametric chord lookup.
- Coupling: Normalized chord `u`, transport compiled data and destination offset are coupled; output belongs to the caller.
- Numerical decisions: Deterministic binary64 spline evaluation in metres written into `out`.
- Approximation: Evaluates the compiled spine spline exactly as declared; no per-query fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses compiled transport tables; callers must call `update` after edits. No hidden cache.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.tangent` writes the unit tangent in increasing chord-parameter direction (including past turn-backs via the onward direction) into the caller's buffer. It owns packed spine tangent queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Three tangent scalars are requested; one spline derivative evaluation and normalization at clamped `u`.
- Shape construction: Inapplicable; reads the compiled spine curve derivative.
- Spatial queries: Inapplicable; parametric derivative lookup.
- Coupling: `u` clamping, transport data and output offset are coupled; turn-back tangent uses the documented onward direction.
- Numerical decisions: Deterministic binary64 derivative/normalization in metres.
- Approximation: Exact derivative direction of the compiled spline; no per-query approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses compiled transport tables without rebuilding; no global cache.
- satisfied: true

# src/geometry/sweep/IAutoMovieSweepTransport.ts#IAutoMovieSweepTransport.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IAutoMovieSweepTransport.frame` writes twelve scalars (origin, first axis, second axis, normal) at clamped `u`, requiring the transport to be compiled with frames. It owns packed sweep-frame queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Twelve frame scalars are requested; one frame-table lookup/evaluation at clamped `u`.
- Shape construction: Inapplicable; reads the compiled transport frame table.
- Spatial queries: Inapplicable; parametric frame evaluation.
- Coupling: `u` clamping, optional frame compilation and output offset are coupled; missing compiled frame at `u` throws as documented.
- Numerical decisions: Deterministic binary64 frame composition/rotation; first-axis twist is bounded by the declared 0.05-degree bound except beside cusps/tight turns.
- Approximation: Frame law includes the documented 0.05-degree transport twist bound and exceptions at cusps/tight turns; missing frames throw rather than interpolating unproved tables.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the transport's compiled frame table across `frame` queries; callers recompile with `update` after edits and no cache is shared globally.
- satisfied: true
