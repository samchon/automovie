# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

For a derived curve, [least-work/fitCurve](../../src/internal/least-work/fitCurve.ts) checks for a midpoint miss before spending extra work on proof. In `prove`, a measured miss returns `beyond`. A gap that is too short to split or lacks a usable bound on either half can return `open` before another reading. Where the proof alone calls for subdivision, [PROOF_LIMITS](../../src/internal/curve-writing/PROOF_LIMITS.ts) allows four halvings per gap and stops further proof splits once 16 gaps have reached that depth limit. An exhausted proof returns `open`. Neither a passing midpoint nor this work limit certifies the interior. [curve-writing/fitCurve](../../src/internal/curve-writing/fitCurve.ts) is a separate fitter with its own sample and error comparisons, and this operation does not rest on it.

[layBases](../../src/internal/least-work/layBases.ts) keeps a skipped body's slot in the movement. `skippedPiece` defers reading the rest row and allocating the coordinate slots until first use. [coordinatesOnWay](../../src/internal/least-work/coordinatesOnWay.ts) lists for a reading only the coordinates on the way from each root to a read link, and those that carry its holders.

Compiles declared base motions, coordinate shares, moving-frame roots, and coupled followers (tables, sums, planar loops, crank/swing followers) into piecewise cubic curves per body (`src/internal/least-work/layBases.ts`). What differs between rigs enters as data: the bases name their bodies, [rootBodies](../../src/internal/least-work/rootBodies.ts) reads which bodies each root waits for, and [layBody](../../src/internal/least-work/layBody.ts) reads the couplings and coordinates of the rig. No branch names a motion, action, character or rig. It runs no pose solve and reads no contact relation, and delegates curve construction and coupling propagation to helpers in `src/internal/least-work/`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. When `demand` is supplied, `layBases` marks only demanded roots, demanded coordinates, and transitive root-frame dependency owners, returning lazy `skippedPiece` placeholders for unrequested bodies and skipping root-frame dependency ordering for coordinate-only demand. An unrequested body has `null` place, attitude and coordinates, and `layBody` is never called for it, so its keys, rig and couplings are not read. Laying costs grow with the requested bodies and those their root frames wait for.
- Direct calculation: reviewed and applied. Evaluates keyed, eased, even, and fastest coordinate paces directly into exact cubic segments, shares comfort weights analytically, and preserves unchanged carried root curves by reference (`alone?.place === way.place && alone.attitude === way.attitude`).
- Solving: reviewed and applied. Solves no contact or inverse-kinematics poses; evaluates closed-form or local algebraic follower laws (tables, linear sums, planar rings) and falls back to keyed cubics with error findings when pace constraints cannot be met.
- Decomposition: reviewed and applied. Orders bodies topologically with a binary min-heap on root-frame dependencies, breaking cycles deterministically with a `conflict` finding and leaving independent bodies uncoupled.
- Bounds: reviewed and applied. Clamps share comfort solutions to coordinate ranges, enforces fastest-pace acceleration/braking limits, and breaks root-frame cycles in one pass without unbounded iteration. `least-work/fitCurve.ts` halves no piece below the time tolerance and reads no closer than 1/64 of it.
- Simplification: reviewed and applied. Uses typed arrays (`Int32Array`, `Uint8Array`) and an explicit min-heap for deterministic topological ordering, and defers `skippedPiece` coordinate/still array allocation until read. [keyedWay](../../src/internal/least-work/keyedWay.ts) reads the `incoming` side of each key once in one pass and cuts one run at each step, so keys with many steps cost their number and not its square.
- Approximation: reviewed and applied. Keyed and eased paces are cubics themselves. Damped paces, roots in moving frames, turns, rings and the followers of rods, swings, products and repeating tables are fitted by `least-work/fitCurve.ts`. For a ring the caller bounds the miss of a piece from the gap that its cubics leave in the ring, so just the ends of pieces are solved. The other callers supply the greatest first to fourth rate of the movement over a part without a knot. A piece is written unread where `d^4 / 384` times the fourth rate stays within half the tolerance. Any other piece is read at both quarters and the middle. Between two readings the miss is at most the greater known one, `4/27 d` times both known rates of the miss, and that rest. Beside a corner the first rates bound it. Further readings follow until each part is covered, and a reading that misses halves the piece. Where no part that begins at a second has a bound, the later half of the time is asked, so what follows an unsettled begin is proved. A piece that stays without a bound is compared at its places, and its time is told as an `undecided` warning. These places are named below. The corners of a table of one round are rounded by `least-work/roundCorners.ts`, whose seconds follow from the jump of the rate and the greatest second rate beside it.

`least-work/followTable.ts` now states directly when a step has no interior second. `least-work/prepareSphericalRing.ts` refuses a radius, closing rate or residual that passes the range of a number, where it asked for finiteness before. Both serve the followers and rings above. Each value that is refused is one from which no ring can be laid, and every other takes the same branch as before.

The rates come from these files in `src/internal/least-work`:

| Movement | Bound |
| --- | --- |
| Even, fastest and damped paces | `timedWay.ts` with `pieceVariation.ts`, `fadeVariation.ts` and the turn of `keyWay.ts` |
| A root on its way, or in a moving frame | `rideTrack.ts`, `layTrack.ts` and `rootAxes.ts` with `carryVariation.ts` and `boundFrame.ts` |
| Rods, swings, products and repeating tables | `followLed.ts` with `boundLaw.ts` and `lawVariation.ts` |
| Rings in a plane and on a sphere | `followRing.ts` with `ringMiss.ts` |

`boundFrame.ts` follows links, offsets, carried, aligned, held and delayed frames, a common mass (`boundMass.ts`), an aim (`boundAim.ts`) and frames with curves of their own. Two kinds of frames can jump, and each has a bound over every part along which the source proves that it does not.

- Between others the attitude is the leading direction of a matrix. `boundBetween.ts` bounds from below the gap between its two greatest values. While that gap stays open over the part, the direction cannot jump, and the rates follow from it.
- A projected frame follows one law while its line ends on the same face and passes every other solid. `landingVariation.ts` compares the way of the end with the margin to the rim, and `passesBox.ts` finds a direction that parts the line from the box around each other solid. `boundProjected.ts` then takes the rates of that one face. It serves boxes, balls, capsules, cylinders and level or even ground.

A part that can meet a jump has no bound, so the fit reads on toward the jump and halves there.

`movingFrame.ts` cuts a common mass where a relation begins or ends, because the mass jumps there. A lead that changes takes a body up or lets it go only where it leaves or reaches 0 or 1. `prepareMassGroups.ts` takes the range of the lead over the part, and the bound holds wherever that settles the bodies. `cutAtPartings.ts` splits an entry in which a link comes off, so the link is bounded with its body before that second and by its own curve after it.

These places have no bound: two attitudes that lead alike, a line that starts inside of a solid, meets nothing or passes a solid within its box, a face of a hull, a mesh, a height grid or graded ground, a common mass at the second at which a lead takes a body up or lets it go, an aim whose direction is not settled, and a stretched ring. `openFit.ts` tells the time of each such piece as an `undecided` warning, as it does for a fit that stays open at 1/64 of the time tolerance. So no curve is given as proved that is not.

The fallback for such a place is its law, read while the curves are laid. Each second of `instants` within the time of a body is a knot of every fit above, so the curve has the value and the rate of the law there on both sides. [layStated](../../src/internal/root-carrying/layStated.ts) passes the second of a point demand. This is accuracy at that second alone. It bounds nothing beside it, and the warning for the time around it stays.

[listBoundChain](../../src/internal/mass-movement/listBoundChain.ts) uses the same standing placement as `poseBody` when the curves of a fixed root are absent. Its joint curves still enter the bound.

The proof's readings are limited by the input and by two constants. Its halvings stop at [PROOF_LIMITS](../../src/internal/curve-writing/PROOF_LIMITS.ts): a span is halved at most `halvings = 4` times for its bound alone, and after `unmet = 16` spans stay open at that depth none is halved for it any more. Halvings that a missed reading asks for stop at the time tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares curves once before playback and reuses carried root curves directly when no base overrides them, with no global cache or `WeakMap`, while `revise` threads explicit `IEdition` keyed curve reuse across edits. A reused piece has to match both of its complete knots, and a reused curve all of them and its tolerance ([knotCurve](../../src/internal/least-work/knotCurve.ts)). So an edit and its undo are answered from the current knots and give what a fresh `lay` gives.

- satisfied: true

# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.revise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiles declared base motions through `layBases` while passing a `writeKeyed(before?.curves ?? [])` writer so unchanged keyed curve spans can be carried forward from the prior `IEdition` (`src/services/AutoMovieKinematicsBaseLaying.ts`, `src/internal/least-work/writeKeyed.ts`). General across all rigs and bases with no motion-specific branches; delegates all motion compilation to `layBases` and piece-level knot comparison to `knotCurve`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inherits `demand`-driven body and coordinate skipping from `layBases`, and skips recomputing individual keyed pieces whose adjacent knots and tolerance match the previous edition in `knotCurve`. A track whose knots and tolerance all match returns the earlier curve object itself (`sameInput(old.knots, knots)`); otherwise each unchanged piece is copied and only the changed ones are written.
- Direct calculation: reviewed and applied. Indexes `before.curves` once into a `Map<string, IKeyedCurves.IWay[]>` in `writeKeyed` for O(1) lookup per track visit.
- Solving: reviewed and applied. Runs no pose solver or simulation beyond the local algebraic follower evaluations inside `layBases`.
- Decomposition: reviewed and applied. Tracks reuse per named track and per piece between adjacent knots so an edit to one key invalidates only neighboring pieces that read it.
- Bounds: reviewed and applied. Requires exact complete-knot equality (`knotCurve`) before reusing a previous piece and preserves `unsupported` flags on carried ways.
- Simplification: reviewed and applied. `src/internal/least-work/writeKeyed.ts` skips allocating `earlier` when `before.length === 0` and folds the per-name visit cursor into `{ ways, next }` entries instead of maintaining a separate `visits` map.
- Approximation: reviewed and applied. A reused keyed piece is the earlier one itself. Everything that is fitted comes from `layBases` and so from `least-work/fitCurve.ts`, which bounds the miss of each piece as `lay` describes. What has no bound is fitted anew at each revision, with the knots at `instants` of that revision, and told by the same `undecided` warning.

The same changes to `least-work/followTable.ts` and `least-work/prepareSphericalRing.ts` reach this operation through `layBases`. Its own steps are the same.

The answer rests on the source that `lay` names.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Designed specifically for incremental edit reuse without global caches or `WeakMap` by threading an explicit `IEdition` through `writeKeyed` into `layBases`. [writeKeyed](../../src/internal/least-work/writeKeyed.ts) indexes the earlier edition by track name inside the call and holds nothing afterwards. A name alone never reuses a curve: [knotCurve](../../src/internal/least-work/knotCurve.ts) also compares kind, width, tolerance and knots, and refuses a track marked `unsupported`.

- satisfied: true
