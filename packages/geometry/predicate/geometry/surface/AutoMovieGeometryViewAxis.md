# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.straight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`straight` forwards origin and chart axes to `src/internal/surface-frame/engineViewAxis.ts#straight`, returning a straight section-plane axis or a finding when `u`/`v` are not unit and square within 64 binary64 roundings. It owns shared straight view-axis construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one straight axis (or finding); constant-size admission of origin/u/v and frame construction.
- Shape construction: The section frame is `(origin + station * (v x u), u, v)` with fixed chart directions; no mesh is built.
- Spatial queries: Inapplicable; direct linear frame evaluation.
- Coupling: `u`/`v` admission (unit and orthogonal within 64 roundings) is coupled to the constructed axis; violations return findings instead of building an invalid frame.
- Numerical decisions: Binary64 dot norms and orthogonality tolerance (64 roundings) in `engineViewAxis.ts`.
- Approximation: No approximation; exact admitted frame arithmetic in binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned axis closure owns its fixed origin/axes, no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.horizontal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`horizontal` calls `src/internal/surface-frame/engineViewAxis.ts#horizontal`, returning the level plane at each world height with `+X`/`+Z` axes. It owns shared horizontal view axes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One horizontal axis is requested; frame construction is constant-time.
- Shape construction: The frame has origin `(0, station, 0)` and fixed axes `+X`/`+Z`; no mesh built.
- Spatial queries: Inapplicable; direct param evaluation.
- Coupling: Station directly maps to world height; axes are fixed unit directions.
- Numerical decisions: Exact binary64 identity structure and additions.
- Approximation: None beyond binary64 representation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returned axis owns fixed chart directions, no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.level

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`level` forwards two height-against-origin outlines to `src/internal/surface-frame/engineViewAxis.ts#level`, returning an axis whose level planes drift along `(x(s), s, z(s))` with `u=+X`, `v=+Z`. It owns shared level view axes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one level axis or combined findings; both outlines are admitted and their jets/ranges reused for frame origin evaluation.
- Shape construction: Each section remains horizontal (`+X/+Z` axes); origin drifts by the two source outlines' values at station, continuing end tangents past knots as documented.
- Spatial queries: Inapplicable; station-parametric outline evaluation.
- Coupling: Both outlines' admissions and parameter domains are coupled into findings/axis; station frame origin needs both x and z values/jets consistently.
- Numerical decisions: Binary64 outline evaluation/jets in `engineViewAxis.ts` and `engineViewOutline*`.
- Approximation: Level planes stay exact horizontal; origin drift follows each outline's declared interpolation (natural cubic/requested quintic, end-tangent continuation).
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned axis owns the prepared outlines and reuses their admitted curves/jets across `at`/`jet` calls; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.jointed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`jointed` forwards centres, turn half-lengths and up vector to `src/internal/surface-frame/engineViewAxis.ts#jointed` (built on `AutoMovieGeometryViewJointedPath.prepare`/`create`), returning a jointed section axis or admission findings. It owns shared jointed view axes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one jointed axis or findings; path segments/turns are prepared once and frames evaluate by arclength.
- Shape construction: Each interior centre has a quintic smoothstep `10x^3-15x^4+6x^5` turn of half-length `h` over `2h` arclength, symmetric about the corner bisector; frame `u` starts from admitted `up` and rotates with each joint (minimal rotation for planar turns), `v = u x t`.
- Spatial queries: Inapplicable; arclength-parametric path evaluation.
- Coupling: Centres, half-lengths, `up` conditioning (normal projection >1e-9 of norm) and cumulative arclength are coupled in admission/preparation; broken premises return findings.
- Numerical decisions: Binary64 quintic turn integration and Rodrigues/minimal rotation; subnormal/oversized projections recomputed after max-component scaling as documented.
- Approximation: Quintic turns and minimal transport are the declared C2 axis construction; gates on half-lengths/up conditioning prevent unresolved frames.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared path data/turns are owned by the returned axis and reused across calls; no global/hidden cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.runs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`runs` forwards centres and halves to `src/internal/surface-frame/engineViewAxis.ts#runs`, returning straight-run station ranges for placing sites on a jointed axis, or admission findings. It owns shared jointed run reporting in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests straight runs `(from,to,start,end)` per segment; preparation computes segment/turn setback lengths once.
- Shape construction: Straight runs reserve previous/next turn setbacks; station mapping is `start + (x - from)` within `[from,to]`, with first run from zero.
- Spatial queries: Inapplicable; segment-offset mapping only.
- Coupling: Turn half-lengths set back segment intervals; cumulative arclength couples run starts/ends and adjacent turns.
- Numerical decisions: Binary64 length/arclength accumulation in `engineViewAxis.ts`/jointed-path preparation; invalid centres/halves return findings.
- Approximation: Run bounds follow the declared symmetric turn setbacks; no hidden approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned run records are freshly allocated, no cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.minimal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`minimal` forwards knots, initial `u` and max step to `src/internal/surface-frame/engineViewAxis.ts#minimal`, building a natural cubic spline axis with tangent-square planes and double-reflection minimal rotation. It owns shared curved view axes in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one curved axis or findings; knot spline prepared once and frames transported along stations with step subdivision.
- Shape construction: Natural cubic spline through knot points in station; frame normal aligned with tangent, chart axes transported from first knot by double-reflection minimal rotation, steps subdivided to keep twist within 0.05 degrees except documented tight cases.
- Spatial queries: Inapplicable; station-parametric spline/frame transport.
- Coupling: Knot station ordering, initial `u` projection removal, step size, tangent regularity and twist bound are coupled; vanishing/reversing tangents or invalid premises are refused.
- Numerical decisions: Binary64 natural spline/frame double-reflection; steps divided further to certify the twist bound; past end knots continue straight end tangents.
- Approximation: Double-reflection transport with 0.05-degree twist certification and documented premises; refusal on unresolvable tangent/frame conditions.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned axis owns its prepared spline/frame table and reuses transported frames across `at`/`jet`/`marks` calls; no global cache.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.normal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`normal` forwards a section frame to `src/internal/surface-frame/engineViewAxis.ts#normal`, returning `v x u`. It owns shared frame-normal reading in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the cross-product normal triple is requested; fixed six multiplications/differences.
- Shape construction: Inapplicable; reads frame axes, no shape built.
- Spatial queries: Inapplicable; direct arithmetic.
- Coupling: Uses frame `v` and `u` order (`v x u`) so the returned direction is the station advance direction for orthonormal axes.
- Numerical decisions: Binary64 cross product in `engineViewAxis.ts`.
- Approximation: Exact cross product in binary64; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true
