import type {
  IAutoMoviePreparationHost,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";
import type { IDrawn as Drawn } from "../internal/leg-solving/IDrawn";
import type { ILeg as Leg } from "../internal/leg-solving/ILeg";
import type { ILegAsked as LegAsked } from "../internal/leg-solving/ILegAsked";
import type { ILegRead as LegRead } from "../internal/leg-solving/ILegRead";
import type { ILegTies as LegTies } from "../internal/leg-solving/ILegTies";
import type { ILooked as Looked } from "../internal/leg-solving/ILooked";
import type { ILooks as Looks } from "../internal/leg-solving/ILooks";
import type { IMovement as Movement } from "../internal/leg-solving/IMovement";
import type { IOpenedLeg as OpenedLeg } from "../internal/leg-solving/IOpenedLeg";
import type { IPassState as PassState } from "../internal/leg-solving/IPassState";
import type { IPasses as Passes } from "../internal/leg-solving/IPasses";
import type { IPlayed as Played } from "../internal/leg-solving/IPlayed";
import type { IReadingNumbers as ReadingNumbers } from "../internal/leg-solving/IReadingNumbers";
import type { IRetimed as Retimed } from "../internal/leg-solving/IRetimed";
import type { ITimed as Timed } from "../internal/leg-solving/ITimed";
import type { ITold as Told } from "../internal/leg-solving/ITold";
import { finishMovement } from "../internal/leg-solving/finishMovement";
import { playMovement } from "../internal/leg-solving/playMovement";
import { playSteps } from "../internal/leg-solving/playSteps";
import { tellWork } from "../internal/leg-solving/tellWork";
import { untestedReport } from "../internal/leg-solving/untestedReport";
import type { IDecision as Decision } from "../internal/schedule-setting/IDecision";
import type { IReplay } from "../internal/span-recalling/IReplay";
import { wantedWays } from "../internal/way-playing/wantedWays";

/** Work out the movement of a leg step by step. */
export namespace AutoMovieKinematicsStepPlaying {
  /** A staging whose moments have their seconds, with what follows from these alone. */
  export type ITimed = Timed;

  /** The looks, clearances and solved parts of one play of a leg, in declaration order. */
  export interface IHistory {
    readonly looks: ILooks;
    readonly solved: IReplay.IHistory;
    readonly clearances?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>;
  }

  /**
   * The services that one compilation calls, bound to its request.
   *
   * Those with a unit are recorded, and the unit names the thing whose answer this is, so
   * that an edit replaces it. The others cost less than a record.
   */
  export type IPasses = Passes;

  /** What is not as it was declared, at a place of the staging. */
  export type IFinding = Passes.IFinding;

  /**
   * What the rounds before have found.
   *
   * A round makes a new state from the old one and reads no answer of its own, so nothing
   * depends on itself.
   */
  export type IPassState = PassState;

  /** The movement of all bodies as far as it is worked out. */
  export type IMovement = Movement;

  /** A time in which the root of one body follows its own curves. */
  export type ILed = Movement.ILed;

  /** The movement of a whole staging, with what is to be said about how it came about. */
  export type IPlayed = Played;

  /** A staging at new seconds, from which its movement is worked out again. */
  export type IRetimed = Retimed;

  /** A look at a movement with the times at which it was made, from which the next play begins. */
  export type ILooked = Looked;

  /** Every look of one play by its place in it, from which a play that differs in little takes what stands. */
  export type ILooks = Looks;

  /** A finished motion with everything in it that is not as declared. */
  export type IDrawn = Drawn;

  /**
   * What is decided and known when a leg of a staging begins.
   *
   * A leg is the time from one decided second to the next. Everything here is named by address,
   * because a group that is taken gives the numbers behind it another meaning. The finished curves
   * follow from the seconds of a plan, so `IOpenedLeg` holds them.
   */
  export type ILeg = Leg;

  /** What is asked of whoever plays one leg. */
  export type ILegAsked = LegAsked;

  /** One reading of a staging, with what was decided so far. */
  export type ILegRead = LegRead;

  /** What the ties of the rigs remember when a leg begins, for each body that has ties which can change. */
  export type ILegTies = LegTies;

  /** Where one movement goes on when a leg begins, in the numbers of the plan of that leg. */
  export type IOpenedLeg = OpenedLeg;

  /** A finding with the time and the bodies that it speaks of. */
  export type ITold = Told;

  /** What the numbers of one reading of a staging are in another one. */
  export type IReadingNumbers = ReadingNumbers;

  /** The end of a leg: a second at which something is decided. */
  export type IDecision = Decision;

  /** One moment at which something is decided. */
  export type IDecisionMoment = Decision.IMoment;

  /** What a moment decides. */
  export type DecisionKind = Decision.Kind;

  /**
   * Work out the movement of all bodies at the seconds that are known.
   *
   * What is stated is laid once for all, and before it the frames that hang on the seconds alone.
   * Behind it the values are found that a statement keeps from a later moment. Then each step finishes
   * its bodies on what the steps before it have finished, so nothing is repeated until two bodies agree.
   * How deep a contact goes into matter that gives way is read once before them, from the weight on it, and
   * is held from then on like a stated number.
   *
   * Within a step the first way of each root that its mass will carry says where the touches
   * rest, and from then on they are held there. The poses at the targets come next. What leaves a
   * contact or comes to one is lifted between them, and what comes too near something is led around it. Then come the masses over the touches, and last the
   * joints that follow both.
   *
   * Before a step sets off, the bodies that a change begins in it get their state from those that end.
   * Then the second of each contact to which it goes is found from the finished movement of its target.
   *
   * When it is played from the begin of a leg on, everything finished stands in front, and each body
   * that begins there goes on from the place and the speed that it has. A step whose bodies all
   * go on needs no work, and neither does one that begins where the leg ends.
   *
   * Behind the bodies of a step run the loose things that wait for them. Where these push a body by more
   * than its balance may miss and its step did not know of it, all steps are played once more with these
   * loads. The better one of both movements stays, and what its bodies did not count is told.
   *
   * A step that asks for other times ends the work at once. The later steps would stand on seconds
   * that no longer hold. The ways between its poses ask first, before its masses, and what its
   * corrected joints need asks after them. A flight asks with the ways, because its fall gives its time.
   *
   * It always gives a movement. A part of the work that finds nothing is told at its body, and the work goes
   * on with the movement as it was before that part.
   *
   * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
   *   movement asks for.
   * @param asked Where a leg goes on and how far it is needed, or `null` for a whole staging.
   * @param before What the play before has seen, at other seconds or with other touches, or `null`. The
   *   answer is the same with it.
   * @param beside What another play has seen at each place, such as the one before an edit. The answer has the
   *   same bits with it. Its bodies and statements need the same numbers.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/leg-solving/playSteps.ts`. Compiles any rig and staging through general passes (`layBase`, `orderRequests`, `sinkContacts`, `prepareSolids`, `leadTargets`, `liftOverEdges`, `leadAround`, `hearMasses`, `playRuns`) with demand-driven `demandedBodies`/`demandedSteps` pruning and zero subject knowledge or `@automovie/human` imports.
   *
   * Gap: latest full Engine CI run `52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red with 3/6334 Kinematics failures (`#8173`, `#8851`, `#8362`) exercised by staging play pipelines, and HEAD has no full green run. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `playSteps.ts`:
   * - Demand and early exits | used | Computes `demandedBodies` and backward-transitive `demandedSteps` from `timed.demand`, skips `prepareSolids` when `!needsSolids(timed.staging)`, skips `replayLoads` when `timed.requests.length === 0`, and exits immediately when a step requests retiming (`solve !== null`).
   * - Staging and independent groups | used | Resolves steps in topological dependency order (`orderRequests`) and records `independent` marks so loose-load replay only re-runs affected downstream steps.
   * - Shared results and proofs | used | Shares play-scoped closures via `bindChecks`, `bindClearances`, `bindPoses`, `recallPoses`, `bindSurfaces`, `bindStarts`, and `bindOrder`, reusing prior `before`/`beside`/`besideClearances` histories across legs and edits.
   * - Cancellation and backpressure | inapplicable | Synchronous leg-compilation pipeline bounded by caller step/round limits.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Lays declared base curves first (`layBase`), solves only unmet target/contact/balance constraints (`leadTargets`, `hearMasses`), and runs loose physics simulation (`playRuns`) only for declared loose bodies.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Rebuilds `timed` wrapper objects multiple times across setup phases and delegates curve/pose/clearance work to inner passes carrying open optimization gaps (`K-OPT-1..9`); geometry packing/symmetry/shared topology/selective detail are inapplicable. Owner: Kinematics (`leg-solving`).
   * - Simplify inner calculations and approximation methods (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, fits, discontinuities, exact fallback) | inapplicable | Orchestrates inner kinematics and physics passes which own their respective numerical methods and tolerances.
   * - Final error check | unresolved | Evaluates composed movement via `checkMovement`/`scoreMovement`, but Engine CI `52459461403` has 3 active Kinematics failures (`#8173`, `#8851`, `#8362`). Owner: Kinematics (`leg-solving`).
   * - Reuse (owners, keys, lifetimes, invalidation, release, incremental edits/undo, no global caches) | used | Play-scoped closures (`bindChecks`, `bindClearances`, `bindPoses`, `bindOrder`) hold no module-level cache or `WeakMap` and are released on return.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | `AutoMovieKinematicsStepPlaying.test.ts` has one broad smoke test (`L22`) and lacks work-count guards bounding `solvePose`/`measureClearances` counts on `beside`/`before` reuse, `demandedSteps` pruning vs an undemanded control, or N vs 2N step scaling; instancing and GPU are inapplicable. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compiles leg trajectories once before playback using play-scoped caches (`bindPoses`, `bindClearances`, `bindChecks`) and optional `before`/`beside` reuse without global caches. Unsatisfied because Engine CI `52459461403` is red with 3 Kinematics failures and `AutoMovieKinematicsStepPlaying.test.ts` lacks work-count and edit-reuse controls. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   */
  export function play(
    declared: ITimed,
    state: IPassState,
    solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
    asked: Pick<ILegAsked, "open" | "ends"> | null = null,
    before: ILooked | null = null,
    beside?: ILooks,
    besideClearances?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>,
  ): ReturnType<typeof playSteps> {
    return playSteps(declared, state, solve, asked, before, beside, besideClearances);
  }

  /**
   * Put what is stated and what was solved together as it is played.
   *
   * The joints come first, because a held thing hangs on those of its holder, and what is locked stands
   * at the value to which all of this has led it. Then each
   * root gets its place and its own correction, and the places at a change of holder are made
   * one. Last comes what rolls, because it follows from the finished ways of both sides.
   *
   * What a run of loose things has moved takes the place of all this over its seconds. Its joints lie there
   * before anything hangs on them, and its roots before and behind the seams of the holders, so that who
   * takes a body over meets it where the run has left it. Behind a release the body goes back to its
   * statements from there.
   *
   * It is the one place that lays the additions, between what is stated and what was solved. So who
   * writes a new stated curve has to know of none.
   *
   * It costs what has changed. Each part remembers what it was made from, by the
   * identity of the curves. A body from which nothing is made otherwise keeps its
   * curves, and a root is placed again only where it, what bears it or what it
   * follows moves otherwise in that time.
   *
   * @param movement What is put together, with the parts of an earlier movement in
   *   `made`. They count only at the same staging and seconds.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/leg-solving/playMovement.ts`. Composes declared base curves, additions (`layAdded`), joint corrections (`foldAll`, `keepRanges`, `keepSwings`, `keepLocks`, `keepLed`), root carrying (`carryRoots`, `keepHolders`), loose runs (`layRuns`), and rolling (`layRolling`) uniformly across any rig without subject knowledge.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards proving `made` body-level reuse. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `playMovement.ts`:
   * - Demand, early exits, staging and independent groups | used | Partitions `joints`, `rooted`, and `laid` work per body via `layByBody`, skipping unchanged bodies whose input curve identities match `movement.made` when `isSameList(movement.made.of, of)` holds.
   * - Shared results and proofs, copy avoidance | unresolved | Counterexample: `playMovement.ts` lines 78-183 flatten `solved`, `moved`, `free`, and reconstruct intermediate piece lists (`listPieces`, `only(...)`) across 5 sequential layer stages even when only one body changed; `beforeStops` and `ledJoints` clone entire `Map`s per call. Owner: Kinematics (`leg-solving`).
   * - Cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Deterministic layer composition over pre-solved piecewise cubic curves; preserves declared layer order (joints before roots before holders before rolling).
   * - Declared motion and closed forms | used | Composes curves directly without iterative solving or simulation, delegating rolling to `layRolling`.
   * - Final error check | unresolved | Relies on downstream movement checks; no dedicated unit test in `AutoMovieKinematicsStepPlaying.test.ts` proves bit-identical incremental `made` reuse vs fresh composition across edits and reverts. Owner: Kinematics (`leg-solving`).
   * - Reuse (owners, keys, lifetimes, invalidation, release, incremental edits/undo, no global caches) | used | Caller-owned `made: IMadeMovement` keyed by exact reference identity `isSameList(made.of, of)` and per-body input lists; zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsStepPlaying.test.ts` proves zero rebuilds of unchanged bodies under `made`, N vs 2N body scaling, or allocation bounds; instancing and GPU are inapplicable. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compiles final layered `IAutoMovieResolvedPieces` once before playback with per-body identity reuse via caller-owned `made` and zero global caches. Unsatisfied because layer staging still clones maps and flattens piece arrays across all bodies, work-count/incremental-reuse tests are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   */
  export function move(
    timed: ITimed,
    movement: Omit<IMovement, "pieces" | "slips">,
  ): IAutoMovieStagingResult<IMovement> {
    return playMovement(timed, movement);
  }

  /**
   * Tell where each declared way leads its frame in the world.
   *
   * It is the way itself at its seconds, whatever moves the frame, and the same one by which the
   * movement is checked while it is worked out. One in a frame that moves goes with that frame as
   * `movement` has it, within the tolerance of the staging. A path that states the rate of a
   * coordinate leads no frame and is not among them.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/way-playing/wantedWays.ts`. Projects declared spatial paths into world coordinates using `movement.pieces` and `timed.staging` tolerance for any rig without subject knowledge, excluding rate-only coordinate paths.
   *
   * Gap: `AutoMovieKinematicsStepPlaying.test.ts` has no direct public unit test covering `AutoMovieKinematicsStepPlaying.ways`, and HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red). Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `wantedWays.ts`:
   * - Demand and early exits | used | Skips non-path statements and coordinate-rate paths immediately; evaluates moving-frame transforms only when a path's reference frame is non-world.
   * - Staging, shared results and proofs, independent groups, cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Projects paths independently per call without sharing world-frame transforms across multiple paths referencing the same moving body; cancellation, solving, simulation, and mesh packing methods are inapplicable. Owner: Kinematics (`way-playing`).
   * - Declared motion, closed forms, inner calculation simplifications, approximation methods | used | Evaluates pre-laid spatial paths and carrier curves directly within `staging.tolerance` without iterative pose solves.
   * - Final error check | unresolved | No direct public test in `AutoMovieKinematicsStepPlaying.test.ts` verifies moving-frame projection accuracy against tolerance or world-frame invariance. Owner: Kinematics (`way-playing`).
   * - Reuse (no global caches) | used | Stateless pure projection over `timed` and `movement.pieces` with zero global cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | Zero unit or work-count tests exist for `StepPlaying.ways` bounding world-frame evaluations or N vs 2N path scaling; instancing and GPU are inapplicable. Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pre-playback projection of declared ways into world curves with no global caches. Unsatisfied because `StepPlaying.ways` lacks public unit tests, work-count controls, and a full green Engine CI run on HEAD. Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   */
  export function ways(
    timed: ITimed,
    movement: Pick<IMovement, "pieces">,
  ): ReturnType<typeof wantedWays> {
    return wantedWays(timed, movement.pieces);
  }

  /**
   * End the movement of some bodies at a second. Every other body keeps its whole one.
   *
   * Each layer is cut by itself and no value changes, so what is played up to there has the same
   * bits. What the additions lay is not touched, because it is made anew from their laws, which
   * have one value on both sides of the cut.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/leg-solving/finishMovement.ts`. Truncates `stated`, `corrections`, `raised`, `pieces`, `led`, `taken`, and `masses` for the requested `bodies` at `second` using exact interval cuts without subject knowledge or runtime solves.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `finishMovement.ts` calls `cutPieces` unnecessarily on untouched bodies. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `finishMovement.ts`:
   * - Demand, early exits and copy avoidance | unresolved | Counterexample: `finishMovement.ts` lines 20-26 invoke `cutPieces(one, interval)` on every piece in `stated`, `corrections`, `raised`, and `pieces` even when `!bodies.has(one.body)` or `interval === one.interval`, unlike `shorten()` on lines 34-37 which returns `one` by reference when unchanged. Owner: Kinematics (`leg-solving`). Repair: short-circuit `interval === one.interval ? [one] : [cutPieces(one, interval)]` and skip scanning layers when `bodies.size === 0`.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Pure structural layer truncation over pre-compiled curve intervals; preserves declared layer and piece order.
   * - Declared motion and closed forms | used | Exact interval clipping (`before`) without re-fitting curves or altering values before `second`.
   * - Final error check | used | Bit-identical preservation of layers before `second` and unaffected bodies verified in `AutoMovieKinematicsStepPlaying.test.ts#each layer of the bodies ends there without another value, and the others go on`, `#a leg without length keeps nothing of them`.
   * - Reuse (no global caches) | used | Stateless pure transform returning a new `IMovement` with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero `cutPieces` allocations for unaffected bodies or N vs 2N piece scaling; instancing and GPU are inapplicable. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless compile-time leg boundary truncation with zero global caches. Unsatisfied because `cut()` fails to return unchanged pieces by reference when `interval === one.interval`, lacks work-count guards, and HEAD has no full green Engine CI run. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   */
  export function finish(
    movement: IMovement,
    bodies: ReadonlySet<number>,
    second: number,
  ): IMovement {
    return finishMovement(movement, bodies, second);
  }

  /**
   * A report that says of every statement that nobody looked at it.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/leg-solving/untestedReport.ts`. Emits an explicit `untested` outcome for every resolved statement in declaration order when motion reporting did not run, never misreporting uncomputed checks as success or zero.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count controls. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `untestedReport.ts`:
   * - Demand and early exits | used | Maps `staging.statements` directly in one `O(S)` pass with zero pose, curve, or clearance evaluation; respects `asked` flags for `corrections`/`comfort`.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, inner calculation simplifications, approximation methods | inapplicable | Pure `O(S)` diagnostic record constructor preserving statement declaration order.
   * - Final error check | used | Marks every statement `untested` with reason `"a report of this movement"` (`AutoMovieKinematicsStepPlaying.test.ts#tell, untested, move, finish, and play execute cleanly across unrelated rigs and scales`).
   * - Reuse (no global caches) | used | Stateless pure function with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero curve/pose reads or `O(S)` N vs 2N scaling; instancing and GPU are inapplicable. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless report fallback constructing `untested` entries in one linear pass with no global caches and zero playback work. Unsatisfied because HEAD has no full green Engine CI run (`52459461403` is red). Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   */
  export function untested(
    staging: IAutoMovieResolvedStaging,
    motion: IAutoMovieStagedMotion,
  ): IAutoMovieStagingReport {
    return untestedReport(staging, motion);
  }

  /**
   * Do a part of the work on a staging, and tell an injected host listener when the part begins and when
   * it has ended. Without an injected listener nothing is told, no ambient global is read, and the work is the same.
   *
   * @param part Name of the part.
   * @param address The statement that it is for, or `null` when it serves several.
   * @param host Explicit progress host injected by the caller. Defaults to an empty host.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/leg-solving/tellWork.ts`. Reads progress telemetry strictly from injected `host.__automovieMotionProgress`, never from ambient `globalThis`, and invokes `work()` directly with zero observer overhead when absent.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks an explicit zero-overhead work-count guard. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `tellWork.ts`:
   * - Demand and early exits | used | Immediately returns `work()` on line 20 when `host.__automovieMotionProgress === undefined`, skipping `event` allocation and `performance.now()` calls.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, inner calculation simplifications, approximation methods | inapplicable | Thin injected-host telemetry wrapper around caller `work()`.
   * - Final error check | used | Uses `try/finally` to emit completion timing even when `work()` throws without swallowing exceptions (`AutoMovieKinematicsStepPlaying.test.ts#tell, untested, move, finish, and play execute cleanly across unrelated rigs and scales`).
   * - Reuse (no global caches) | used | Stateless pure wrapper holding zero module state or `globalThis` reads.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No test verifies zero event allocation/timing calls when `host` is omitted vs demanded emission when listener is supplied; instancing and GPU are inapplicable. Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compile-time progress wrapper with zero retained state and zero playback reads. Unsatisfied because HEAD has no full green Engine CI run (`52459461403` is red). Owner: Kinematics (`leg-solving`).
   *
   * - satisfied: false
   */
  export function tell<Value>(
    staging: string,
    part: string,
    address: IAutoMovieStagingAddress | null,
    work: () => Value,
    host: Pick<IAutoMoviePreparationHost, "__automovieMotionProgress"> = {},
  ): Value {
    return tellWork(staging, part, address, work, host);
  }
}
