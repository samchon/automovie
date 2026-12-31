# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

For a derived curve, [least-work/fitCurve](../../src/internal/least-work/fitCurve.ts) checks for a midpoint miss before spending extra work on proof. In `prove`, a measured miss returns `beyond`. A gap that is too short to split or lacks a usable bound on either half can return `open` before another reading. Where the proof alone calls for subdivision, [PROOF_LIMITS](../../src/internal/curve-writing/PROOF_LIMITS.ts) allows four halvings per gap and stops further proof splits once 16 gaps have reached that depth limit. An exhausted proof returns `open`. Neither a passing midpoint nor this work limit certifies the interior. [curve-writing/fitCurve](../../src/internal/curve-writing/fitCurve.ts) is a separate fitter with its own sample and error comparisons. Its tests do not verify the revised `least-work` branch. No run has established the new branch counts or explained the oscillation timeout.

[layBases](../../src/internal/least-work/layBases.ts) keeps a skipped body's slot in the movement. It defers reading the rest row and allocating the coordinate slots until first use. [coordinatesOnWay](../../src/internal/least-work/coordinatesOnWay.ts) omits whole-set lookups where that set is empty. [The unread-body cases](../../src/internal/least-work/layBases.test.ts) count root, key and rig work with independent moving bodies. W29 in `batch5Checks.test.ts` counts lookups with dependent roots. On c711601 the independent-body check failed and W29 counted 206 and 422 lookups for 24 and 48 bodies. The revisions have not been run.

Compiles declared base motions, coordinate shares, moving-frame roots, and coupled followers (tables, sums, planar loops, crank/swing followers) into piecewise cubic curves per body (`src/internal/least-work/layBases.ts`). Applies the same general passes across unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`, `HORSE_TROTS_STAGING`, linkages, and follower rigs in `src/services/AutoMovieKinematicsBaseLaying.test.ts`) with no motion-, action-, character-, or rig-specific branches. Runs zero pose solves or contact relations; delegates curve construction and coupling propagation to internal helpers in `src/internal/least-work/`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests) including demand pruning and edit/restore parity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. When `demand` is supplied, `layBases` marks only demanded roots, demanded coordinates, and transitive root-frame dependency owners, returning lazy `skippedPiece` placeholders for unrequested bodies and skipping root-frame dependency ordering for coordinate-only demand (`revising a keyed lift shares unchanged curves and follows an edit and its undo` verifies body 1 curves stay `null` when only body 0 root is demanded; previously passed).
- Direct calculation: reviewed and applied. Evaluates keyed, eased, even, and fastest coordinate paces directly into exact cubic segments, shares comfort weights analytically, and preserves unchanged carried root curves by reference (`alone?.place === way.place && alone.attitude === way.attitude`).
- Solving: reviewed and applied. Solves no contact or inverse-kinematics poses; evaluates closed-form or local algebraic follower laws (tables, linear sums, planar rings) and falls back to keyed cubics with error findings when pace constraints cannot be met.
- Decomposition: reviewed and applied. Orders bodies topologically with a binary min-heap on root-frame dependencies, breaking cycles deterministically with a `conflict` finding and leaving independent bodies uncoupled.
- Bounds: reviewed and applied. Clamps share comfort solutions to coordinate ranges, enforces fastest-pace acceleration/braking limits, and breaks root-frame cycles in one pass without unbounded iteration. `least-work/fitCurve.ts` halves no piece below the time tolerance and reads no closer than 1/64 of it.
- Simplification: reviewed and applied. Uses typed arrays (`Int32Array`, `Uint8Array`) and an explicit min-heap for deterministic topological ordering, and defers `skippedPiece` coordinate/still array allocation until read; `a keyed base keeps both sides of %i consecutive steps` bounds `incoming` property reads to `[count, 2 * count]`.
- Approximation: reviewed and applied. Keyed and eased paces are cubics themselves. Damped paces, roots in moving frames, turns, rings and the followers of rods, swings, products and repeating tables are fitted by `least-work/fitCurve.ts`. For a ring the caller bounds the miss of a piece from the gap that its cubics leave in the ring, so just the ends of pieces are solved. The other callers supply the greatest first to fourth rate of the movement over a part without a knot. A piece is written unread where `d^4 / 384` times the fourth rate stays within half the tolerance. Any other piece is read at both quarters and the middle. Between two readings the miss is at most the greater known one, `4/27 d` times both known rates of the miss, and that rest. Beside a corner the first rates bound it. Further readings follow until each part is covered, and a reading that misses halves the piece. Where no part that begins at a second has a bound, the later half of the time is asked, so what follows an unsettled begin is proved. A piece that stays without a bound is compared at its places, and its time is told as an `undecided` warning. These places are named below. The corners of a table of one round are rounded by `least-work/roundCorners.ts`, whose seconds follow from the jump of the rate and the greatest second rate beside it.

`least-work/followTable.ts` now states directly when a step has no interior second. `least-work/prepareSphericalRing.ts` refuses a radius, closing rate or residual that passes the range of a number, where it asked for finiteness before. Both serve the followers and rings above. Each value that is refused is one from which no ring can be laid, and every other takes the same branch as before. The results predate these edits.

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

These cases check the bounds against readings that do not use them.

- `src/internal/least-work/fitCurve.test.ts` fits a movement whose waves lie between the places that are read, a bound that begins late, a piece that a proof bounds itself and a movement without a bound. It counts readings.
- `src/internal/least-work/boundFrame.test.ts` compares differences up to the fourth order of frames between others and on six surfaces, and asks for no bound across a rim.
- `src/internal/least-work/movingFrame.test.ts` follows a link that comes off inside of an entry. [listBoundChain](../../src/internal/mass-movement/listBoundChain.ts) uses the same standing placement as `poseBody` when the curves of a fixed root are absent. Its joint curves still enter the bound. The original rotating perch case in [searchPose.test.ts](../../src/internal/pose-solve/searchPose.test.ts) reported both fits as undecided before this change. Both the one and two second departures then passed with no findings. Both detached-link cases passed as well.
- `src/internal/least-work/followRing.test.ts` compares cranks and a ring on a sphere with their closed forms and counts solves.
- `src/internal/least-work/boundMass.test.ts` compares a common mass with its speed before and after a relation takes a body up, and beside the seconds at which a lead does.
- `src/internal/least-work/tableVariation.test.ts` compares a repeating table with readings across its rows and rounds, and `src/internal/least-work/roundCorners.test.ts` a rounded corner with the two bent pieces that meet there.
- `a root on a surface without a bound is told once for its place and once for its attitude, and one on a box is not` in `src/services/AutoMovieKinematicsBaseLaying.test.ts` lays the same base on a hull and on a box.

None of them has run on the present source. The cost of the proof on whole productions is not measured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares curves once before playback and reuses carried root curves directly when no base overrides them, with no global cache or `WeakMap`, while `revise` threads explicit `IEdition` keyed curve reuse across edits. `AutoMovieKinematicsBaseLaying.test.ts` (`revising a keyed lift shares unchanged curves and follows an edit and its undo`) verifies demand pruning, edit invalidation, and exact restore parity against fresh `lay` calls.

- satisfied: true

# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.revise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Compiles declared base motions through `layBases` while passing a `writeKeyed(before?.curves ?? [])` writer so unchanged keyed curve spans can be carried forward from the prior `IEdition` (`src/services/AutoMovieKinematicsBaseLaying.ts`, `src/internal/least-work/writeKeyed.ts`). General across all rigs and bases with no motion-specific branches; delegates all motion compilation to `layBases` and piece-level knot comparison to `knotCurve`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inherits `demand`-driven body and coordinate skipping from `layBases`, and skips recomputing individual keyed pieces whose adjacent knots and tolerance match the previous edition in `knotCurve` (`revising a keyed lift shares unchanged curves and follows an edit and its undo` asserts exact `row.curve === first.curves[i].curve` identity reuse, edit parity against `lay`, and undo parity against `first`, previously passed).
- Direct calculation: reviewed and applied. Indexes `before.curves` once into a `Map<string, IKeyedCurves.IWay[]>` in `writeKeyed` for O(1) lookup per track visit.
- Solving: reviewed and applied. Runs no pose solver or simulation beyond the local algebraic follower evaluations inside `layBases`.
- Decomposition: reviewed and applied. Tracks reuse per named track and per piece between adjacent knots so an edit to one key invalidates only neighboring pieces that read it.
- Bounds: reviewed and applied. Requires exact complete-knot equality (`knotCurve`) before reusing a previous piece and preserves `unsupported` flags on carried ways.
- Simplification: reviewed and applied. `src/internal/least-work/writeKeyed.ts` skips allocating `earlier` when `before.length === 0` and folds the per-name visit cursor into `{ ways, next }` entries instead of maintaining a separate `visits` map.
- Approximation: reviewed and applied. A reused keyed piece is the earlier one itself. Everything that is fitted comes from `layBases` and so from `least-work/fitCurve.ts`, which bounds the miss of each piece as `lay` describes. What has no bound is fitted anew at each revision, with the knots at `instants` of that revision, and told by the same `undecided` warning.

The same changes to `least-work/followTable.ts` and `least-work/prepareSphericalRing.ts` reach this operation through `layBases`. Its own steps are the same.

The answer rests on the source that `lay` names. Its new cases have no run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Designed specifically for incremental edit reuse without global caches or `WeakMap` by threading an explicit `IEdition` through `writeKeyed` into `layBases`. `revising a keyed lift shares unchanged curves and follows an edit and its undo` verifies exact curve-object identity sharing (`row.curve === first.curves[i].curve`), edit invalidation matching fresh `lay`, and exact undo parity.

- satisfied: true
