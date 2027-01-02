# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.bound

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bound` delegates to `boundMotion` (`src/internal/staged-motion/boundMotion.ts`), which encloses link volumes, loose points, speed and acceleration over an interval from curve coefficients and solid geometry. It is a generic rigid/point bounding query, uses Geometry and Interface, and performs no gravity, mass, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only requested bodies/links and the clipped interval are bounded; bodies absent from the interval have no entry, and no excluded physics work runs.
- Direct calculation: Link placements and derivatives come directly from prepared curves and `TreeSweep` sweeps; solid enclosure sizes come from Geometry measurements (`measureSolid`, `boundGround`).
- Solving: No coordinate or target is solved; bounds are computed by interval arithmetic over curve pieces.
- Decomposition: Time is cut at curve knots and holder changes (`cutChain`, `heldSpans`); links are chained carrier-before-child and bounded independently within sections.
- Bounds: Polynomial coefficient/derivative bounds enclose each piece; `BOUND_ROUNDING` expands for rounding, and attitude pieces whose bound fails are reported `undecided` with no entry.
- Simplification: Continuous sections reuse previous end sweeps when values/rates match bit-for-bit; `boxesOnly`/requestedLinks restrict sweeps and solid measurement to needed links.
- Approximation: Enclosures are conservative bounds of continuous curves (not samples), widened for binary64 rounding; looser boxes are accepted with no false claim of exact reach.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bound` is stateless except its optional internal cache argument; each call prepares its own `recent`/scratch buffers and does not keep results. Callers needing repeated queries can reuse `prepare`'s measured solid sizes deliberately.

- satisfied: true

# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` binds a motion into a closure holding a `measured` map and delegates each query to `boundMotion` (`src/internal/staged-motion/boundMotion.ts`). It is a generic geometric bounding preparation with no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: First use measures each rig's solids/grounds once; later questions reuse those sizes and compute fresh bounds only for selected bodies/seconds, with no excluded physics work.
- Direct calculation: Calls `boundMotion` directly; solid/ground sizes are stored once per rig/link and reused.
- Solving: No coordinate/target solve; bounds are interval enclosures only.
- Decomposition: The cache is keyed per rig then per measured link, while interval/body/link decomposition is delegated to `boundMotion`.
- Bounds: Same conservative `boundMotion` enclosure/rounding rules; no result bounds are cached between calls, so each question gets fresh bounds.
- Simplification: Reuses measured solid sizes and ground entries across queries of the same motion without rebuilding them.
- Approximation: Only conservative bounds are produced; unchanged from `bound`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` is an explicit caller-owned preparation: the returned closure holds the motion reference and a `measured` `Map` of solid sizes, but no earlier answers or findings, and it is replaced by calling `prepare` again for an edited motion. This is request/consumer-scoped, not a global cache; it is documented as invalidated by preparing an edited motion.

- satisfied: true
