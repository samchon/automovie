import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { ILeg } from "../internal/leg-solving/ILeg";
import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPassState } from "../internal/leg-solving/IPassState";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type { IAskedDuration as AskedDuration } from "../internal/schedule-setting/IAskedDuration";
import { openMoments } from "../internal/schedule-setting/openMoments";
import { setTimes } from "../internal/schedule-setting/setTimes";
import { settleMoments } from "../internal/schedule-setting/settleMoments";
import type { IWay } from "../internal/way-playing/IWay";
import type { AutoMovieKinematicsMomentTimes } from "./AutoMovieKinematicsMomentTimes";

/** Set the seconds of the moments of a leg. */
export namespace AutoMovieKinematicsTimeSetting {
  /** A bound between two moments that was found while the movement was worked out. */
  export type IAskedDuration = AskedDuration;

  /**
   * Give every moment its second, and every way its time.
   *
   * It is asked again when a round has found that some movement needs longer. The declared
   * durations stand first in the list, so their numbers are the same in every round.
   *
   * Stated seconds count before the limits of the rigs, and these before what the rounds have
   * found. The solve itself tells which bounds gave way, so nothing is tried one by one. A
   * movement that is given less time than its limits need is played in the time that it has, and
   * only such a one loses its limits.
   *
   * A stated speed at the end of a way gives way before a stated second does. Only a way whose
   * latest end contradicts the rest loses it, and every other one keeps its speed.
   *
   * Stated times that contradict each other by themselves have seconds all the same, with a finding
   * for each contradiction. What a round has found and a stated second forbids is not told here,
   * because the check of the finished curves names the limit that is passed.
   *
   * How fast a way banks, and how fast a rate changes, is known only at some seconds. So these are
   * set a second time where one of both needs longer.
   *
   * A pass that lasts as long as a frame needs for a way is known only when the paths and the bases are laid.
   * So the times are set a second time with what these tell.
   *
   * A contact with something that moves gets the earliest second that its bounds allow. Who goes there
   * waits for its target until a round has found where both meet.
   *
   * A path that cannot be played at its seconds is told and left out, and the times are set once more
   * without it, because it asks for none any more.
   *
   * An event and a choice that no leg has decided never come. What waits for one does not happen, and
   * the answer holds the staging as it is played without it. What has passed keeps its second to the
   * last bit. Where something that is in force is called off later, the seconds are those that hold as
   * if it were not, because the movement up to there knows nothing of it.
   *
   * @param props.state What earlier rounds have found.
   * @param props.leg What is decided when the leg begins. Absent, nothing ever is, and everything is
   *   planned at once with whatever calls it off.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/schedule-setting/setTimes.ts` calling `openMoments`, `passedTimes`, `boundWays`, `boundKeys`, `passes.solveTimes`, `boundRates`, `settleMoments`, `cutSchedule`, `playWay`, `boundBanks`, and `applyRidingSupports`. Schedules all staging moments on one clock generically without subject logic, isolating contradictory bounds or unplayable paths into findings.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red, and `src/internal/moment-times/earliestMoments.ts` + `relaxAcyclicMoments.ts` have uncommitted peer edits under review), and `setTimes` lacks work-count guards. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `setTimes.ts`:
   * - Demand and early exits | used | Skips the `/rates` re-solve when `quicker.length === 0`, carries `IPreparedTimes` (`open`, `keys`, `begin`, `unit`, `limits`) across internal retries (`runSetTimes`), and caches `bankPlayed` path evaluations across banking checks.
   * - Staging, independent groups, shared results and proofs | unresolved | Counterexample: `setTimes.ts` lines 165-195 solve the full moment plan, run `planOf(first)` (which calls `settleMoments` cloning staging), then solve `/rates` from scratch when any rate bound is tightened instead of reusing the prior schedule warm basis or checking only affected components. Owner: Kinematics (`schedule-setting`).
   * - Cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Schedule coordinator delegating LP/difference-constraint solving to `passes.solveTimes` (`AutoMovieKinematicsMomentTimes.solve`) and curve playing to `playWay`.
   * - Declared motion, closed forms, copy avoidance | unresolved | Concatenates `[...staging.durations, ...bounds.map(...)]` per solve call and rebuilds `settleMoments` copies even when no moment is `Infinity`. Owner: Kinematics (`schedule-setting`).
   * - Final error check | used | Checks `isShort` against `least - tolerance`, drops unplayable paths with findings, and verifies shifted keyed turns in `AutoMovieKinematicsTimeSetting.test.ts#turns at each keyed second from a shifted start, including between points`, `#open, settle, and set schedule moments, unresolved events, and cuts across unrelated stagings and time scales`.
   * - Reuse (owners, keys, lifetimes, invalidation, no global caches) | used | Keyed through `passes.solveTimes(round + part, ...)` using decision-based `unit` IDs so leg edits reuse session records; zero module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsTimeSetting.test.ts` bounds `solveTimes` calls (1 when `quicker.length === 0` vs 2 when rate bounds tighten), `bankPlayed` cache hits, or N vs 2N moment/statement scaling; instancing and GPU are inapplicable. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compiles the staging moment schedule and `IPlayedWay` map once per leg before playback using caller-keyed `passes.solveTimes` with zero global caches. Unsatisfied because `setTimes` re-solves full schedules on rate/bank tightening without warm-basis reuse, lacks work-count controls, and HEAD has no full green Engine CI run. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   */
  export function set(props: ILegRead & {
    readonly passes: IPasses;
    readonly ways: readonly IWay[];
    readonly state: Pick<IPassState, "durations" | "limits" | "wanted">;
    readonly leg?: ILeg;
    readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
  }): IAutoMovieStagingResult<ITimed> {
    return setTimes(props);
  }

  /**
   * The moments of a staging, with those that are not decided yet and those that call something off.
   *
   * No event and no choice is judged yet, so their moments never come.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/schedule-setting/openMoments.ts`. Extracts unresolved event/choice moments, cut records, and moment readers strictly from `staging` declarations without subject knowledge or runtime solving.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `openMoments.ts`:
   * - Demand and early exits | used | `listReaders` exits immediately with `[]` when `staging.end === undefined`, skipping all body/statement/choice reader construction; `cuts` skips muted statements with `from === -1`.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Pure `O(S + C)` declaration extraction preserving statement and cut order.
   * - Copy avoidance | unresolved | `lastBegin` scans backward per continued statement and `cuts`/`events`/`readers` allocate several intermediate `flatMap`/`Array.from` arrays per call. Owner: Kinematics (`schedule-setting`).
   * - Final error check | used | Tested in `AutoMovieKinematicsTimeSetting.test.ts#open, settle, and set schedule moments, unresolved events, and cuts across unrelated stagings and time scales`.
   * - Reuse (no global caches) | used | Stateless pure extraction with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero reader allocation when `staging.end === undefined` vs demanded emission when `staging.end` is set, nor N vs 2N statement scaling; instancing and GPU are inapplicable. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pre-scheduling extraction carried across `setTimes` retries with zero global caches. Unsatisfied because work-count controls are absent and HEAD has no full green Engine CI run. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   */
  export function open(
    staging: IAutoMovieResolvedStaging,
  ): Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "events" | "cuts" | "readers"> {
    return openMoments(staging);
  }

  /**
   * A staging as it is played once its moments have their seconds.
   *
   * What begins at a moment that never comes does not happen, and a body that would begin there
   * is never there. What waits for such a moment to end lasts to the end of the staging. So no
   * later part meets a moment without a second.
   *
   * @param seconds The second of each moment, `Infinity` for one that never comes.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/schedule-setting/settleMoments.ts`. Rewrites bodies and statements whose start or end moment resolved to `Infinity` (unoccurred event/choice) generically without subject logic.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `settleMoments` allocates new arrays even when every moment is finite. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `settleMoments.ts`:
   * - Demand, early exits and copy avoidance | unresolved | Counterexample: `settleMoments.ts` lines 19-38 unconditionally map every body and statement allocating new `bodies` and `statements` arrays and a cloned staging object even when `seconds` contains no `Infinity` entry and `taken === undefined` (the common fully-scheduled case). Owner: Kinematics (`schedule-setting`). Repair: scan `seconds` once for `Infinity` (and check `taken === undefined` + instant `to !== from`) and return `staging` by reference when unchanged.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Pure `O(B + S)` staging rewrite preserving element order.
   * - Final error check | used | Verified in `AutoMovieKinematicsTimeSetting.test.ts#open, settle, and set schedule moments, unresolved events, and cuts across unrelated stagings and time scales`.
   * - Reuse (no global caches) | used | Stateless pure transform with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard checks zero-copy pass-through on all-finite schedules or N vs 2N scaling; instancing and GPU are inapplicable. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless post-schedule rewrite with zero global caches and zero playback work. Unsatisfied because all-finite schedules still allocate full `bodies`/`statements` clones, work-count controls are absent, and HEAD has no full green Engine CI run. Owner: Kinematics (`schedule-setting`).
   *
   * - satisfied: false
   */
  export function settle(
    staging: IAutoMovieResolvedStaging,
    seconds: Float64Array,
  ): IAutoMovieResolvedStaging {
    return settleMoments(staging, seconds);
  }
}
