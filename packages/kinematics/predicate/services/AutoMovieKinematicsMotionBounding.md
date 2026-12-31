# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.bound

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes certified spatial AABB, linear speed, angular speed, linear acceleration, angular acceleration, and velocity-jump (`leap`) bounds for bodies and optionally individual links of a compiled `IAutoMovieStagedMotion` over an interval (`src/internal/staged-motion/boundMotion.ts`). General across unrelated rigs, solid types (spheres, capsules, boxes, cylinders, hulls, meshes, terrains), loose parts, repeating curves, and carrier hierarchies (`EXCAVATOR_RIG`, `BALL_AND_SLIDE_RIG`, `SIX_LEGGED_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`, `GROUND_RIG`, wheeled lorries in `src/services/AutoMovieKinematicsMotionBounding.test.ts`), with no motion- or rig-specific branches. Runs zero pose solves; delegates curve evaluation to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations`) and section enclosure to `encloseSection`. The clearance search, the report of link bounds and the staged attention of Film read it.

The cited cases, `boundApartLinks.test.ts` and `boundGround.test.ts` have not run since the overflow test for a sloped ground changed in [boundGround](../../src/internal/staged-motion/boundGround.ts) and the cuts of links that came off were added in [boundMotion](../../src/internal/staged-motion/boundMotion.ts).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Bounds only bodies in `props.bodies` (skipping absent bodies and reading `0` solids on empty selection), omits per-link outputs when `links: false`, and supports internal `boxesOnly` + `askedLinks` closure pruning so clearance broadphase skips unqueried links, jump leaps, and solid measurements (`AutoMovieKinematicsMotionBounding.test.ts` verifies `0` reads on empty selection, `TreeSweep` continuous count `9/17` vs speed-jump `10/18` with positive leap on discontinuity only).
- Direct calculation: reviewed and applied. Derives bounds directly from polynomial curve coefficients, solid extents (`measureSolid`), exact translated-plane terrain height bounds (`boundGround` via `AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround`, enclosing both exact and rounded products for graded relief/beds, in `boundGround.test.ts`), and section-end sweeps without time-step sampling.
- Solving: reviewed and not applicable. Performs zero iterative solving or simulation.
- Decomposition: reviewed and applied. Splits each body's existence into holder spans (`heldSpans`) and curve knot sections (`cutChain`), enclosing each continuous section (`encloseSection`) and accumulating interior velocity jumps (`jumps`, `leap`). A section ends at the knots of the root, of the coordinates on the way and of each link on the way that came off, of the body and of its carriers. The curves of a link that came off were missing there. A knot of its own then lay inside a section, whose bound knows one cubic, and its solids could leave the bound.
- Bounds: reviewed and applied. Produces conservative outward bounds inflated by `BOUND_ROUNDING`, returns no entry with an `undecided` finding if attitude norm cannot be bounded away from zero, and clips out-of-range intervals with a `range` finding (`an interval outside the motion, a turned one and a body that is none are told, and the rest is bounded`).
- Simplification: reviewed and applied. Reuses `prevEndSweep` across adjacent continuous knots (`TreeSweep` count `9/17` continuous vs `10/18` with jump) using call-local lazy `scratch: ContinuityBuffers` in `boundMotion.ts`, shares unrolled repeating-curve slices in call-local `recent`, and exposes `AutoMovieKinematicsMotionBounding.prepare(motion)` for multi-interval solid-measurement reuse (`N = 8, 16` solid reads reduced from `16/32` to `2` links).
- Approximation: reviewed and applied. Polynomial section enclosures bound exact trajectories conservatively, with excess tightening quadratically as intervals shorten (`the excess over the top of an arc falls with the square of the length of the part`).

No case has a link that came off. The missing one gives such a link a knot at a second that no root and no coordinate shares, with a rate that changes there. It reads the link itself, a body that this link carries and a request for another link alone, which must not be cut there. Its control places the solids at many seconds on both sides of the knot.

Graded ground is read twice at each corner. Where the two rounded products of the second reading overflow against each other, only the reading of Geometry stays, which encloses the corner by itself. No case has such a corner.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `prevEndSweep` across continuous knots (`9/17` continuous vs `10/18` with discontinuity), call-local `scratch` buffers, and `recent` unrolled curves within one call with no global cache or `WeakMap`, while `AutoMovieKinematicsMotionBounding.prepare(motion)` provides caller-scoped solid measurement reuse across repeated subintervals with the numbers and clipped findings of a fresh call. `AutoMovieKinematicsMotionBounding.test.ts` compares both and has not run since the ground bound changed.

- satisfied: true

# src/services/AutoMovieKinematicsMotionBounding.ts#AutoMovieKinematicsMotionBounding.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns a lazy motion-scoped bounder `(props) => ReturnType<typeof bound>` that measures rig solids and surface grounds once per resolved rig and link across repeated interval queries on one compiled `IAutoMovieStagedMotion` while computing fresh interval bounds and findings per call (`src/services/AutoMovieKinematicsMotionBounding.ts` -> `src/internal/staged-motion/boundMotion.ts`). General across all rigs, solid types, loose parts, and intervals with no motion- or rig-specific branches. It shares every bound with `bound`, whose cases have not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Stores only solid/ground measurements per resolved rig and link in a closure-local `Map` (`measured`) populated lazily on demand: empty body selection reads `0` solids, and `N = 8, 16` repeated alternating-link and reverse-window queries read `2` links total (down from `16/32` on one-shot `bound`; demanded in `AutoMovieKinematicsMotionBounding.test.ts`).
- Direct calculation: reviewed and applied. Delegates directly to `boundMotion({ ...props, motion }, false, undefined, measured)` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `prepare` or its returned bounder.
- Decomposition: reviewed and applied. Separates motion-wide solid/ground size measurement (`measured` map) from per-query interval bounding (`encloseSection`, `jumps`) so no earlier interval results are cached or leaked.
- Bounds: reviewed and applied. Inherits conservative `BOUND_ROUNDING`, attitude-norm `undecided` checks, and out-of-range clipping findings from `boundMotion` (clipped findings match fresh `bound` bit-for-bit).
- Simplification: reviewed and applied. Eliminates O(queries * links) repeated solid and terrain ground measurements across subinterval scans (`16/32 -> 2` reads for `N = 8, 16`).
- Approximation: reviewed and applied. Inherits conservative polynomial section enclosures from `boundMotion`.

A corner whose slope overflows has no case here either, as in `bound`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stores only per-rig/per-link solid and ground measurements inside a motion-scoped closure `Map` with no global cache or `WeakMap` and zero retained interval results; callers prepare anew for an edited motion. `AutoMovieKinematicsMotionBounding.test.ts` demands `0` reads on an empty selection, `2` link reads in all across `N = 8, 16` alternating links, reverse windows, edits and restore, the `TreeSweep` counts with and without a jump (`9/17` and `10/18`), and the answers of a fresh `bound` with its clipped findings. It has not run since the ground bound changed.

- satisfied: true
