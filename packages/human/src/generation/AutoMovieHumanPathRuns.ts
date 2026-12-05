import type { IAutoMovieViewAxis } from "@automovie/interface";

import { humanPathRunsCornered } from "../internal/kinematics/path-runs/humanPathRunsCornered";
import { humanPathRunsEnds } from "../internal/kinematics/path-runs/humanPathRunsEnds";
import { humanPathRunsExtreme } from "../internal/kinematics/path-runs/humanPathRunsExtreme";
import { humanPathRunsIdentity } from "../internal/kinematics/path-runs/humanPathRunsIdentity";
import { humanPathRunsJoints } from "../internal/kinematics/path-runs/humanPathRunsJoints";
import { humanPathRunsLength } from "../internal/kinematics/path-runs/humanPathRunsLength";
import { humanPathRunsMap } from "../internal/kinematics/path-runs/humanPathRunsMap";
import { humanPathRunsNearest } from "../internal/kinematics/path-runs/humanPathRunsNearest";
import { humanPathRunsPlace } from "../internal/kinematics/path-runs/humanPathRunsPlace";
import { humanPathRunsRounded } from "../internal/kinematics/path-runs/humanPathRunsRounded";
import { humanPathRunsSmooth } from "../internal/kinematics/path-runs/humanPathRunsSmooth";

/**
 * The runs of a family's path and the material map that carries a station from one person's path to another's by its run.
 *
 * A path is the engine's jointed axis through its centres (`AutoMovieHumanConicLoft.IFamily.centres`): straight between them and
 * turned at each interior centre over the arclength `2 h` of its half length; its stations are arclength from the first centre, mm. A
 * run is the stretch between two consecutive centres. Its ends on the path are exact (`joints`): 0 at the first centre, the middle of
 * each interior centre's turn (the turn's start plus `h`, from the path's own preparation), and the path's whole arclength at the
 * last. The reference conic family's limb law read the interior ends as the
 * path's nearest approach to each centre, which is the same point by the turn's symmetry, and the last as the polyline's length, which
 * is longer than the path by every turn's corner cut; `ends` and `length` keep those readings for comparison.
 *
 * A station keeps its normalized place `tau = (s - start) / (end - start)` within its run when the runs move (`map`); before the first
 * run and past the last it keeps the first or last run's tau, which extends that run's linear map. That map's slope jumps at every run
 * end, so a function composed with it loses its first derivative there. `smooth` is the same carry with the two neighbouring runs'
 * ratios blended over each turn's own window, twice differentiable everywhere. When the runs are the same numbers, both maps are the
 * identity and return their input bit for bit.
 */
export namespace AutoMovieHumanPathRuns {
  /** A point of the figure's frame, mm. */
  export type V3 = readonly [number, number, number] | readonly number[];

  /** Path stations of the run ends, increasing, mm; at least two. */
  export type IRuns = readonly number[];

  /** A run index and its normalized station, extended past the path ends. */
  export type IPlace = {
    /** The run's index. */
    run: number;

    /** The station within the run, 0 at its start and 1 at its end. */
    tau: number;
  };

  /**
   * A station map that also gives its first two derivatives.
   *
   * @evidence contracts/development/design.md#principled-representation The call keeps every `(station) => station` consumer; `jet` adds the derivatives a composed source function needs for its chain rule.
   * @evidence contracts/development/design.md#minimal-and-owned-surface One call signature and one member.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts The derivatives are the map's closed form, never a finite difference.
   * @evidence contracts/development/common.md#meaningful-documentation States units of the value and both derivatives.
   */
  export interface IMap {
    /** The person's station of a reference station, mm. */
    (s: number): number;

    /** `[value mm, first derivative (dimensionless), second derivative per mm]` at a reference station. */
    jet: (s: number) => [number, number, number];
  }

  /**
   * The exact run ends of a jointed path: 0, the middle of every interior centre's turn, and the path's arclength.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The engine's own path preparation dates each turn in arclength; a turn is symmetric about its corner's bisector, so its middle `start + h` is the path's point for that centre, and the path ends one last straight run, less the last set-back, past the last turn.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One preparation and one pass over its turns.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An inadmissible path is refused with the engine's reason; no scan or polyline length stands in.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the centres.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one array.
   */
  export function joints(centres: readonly V3[], halves: readonly number[]): number[] {
    return humanPathRunsJoints(centres, halves);
  }

  /**
   * The twice differentiable material map from one path's runs to another's. Each run has one ratio; across the window `[J - h, J + h]`
   * of an interior run end `J` the ratio turns from the run before to the run after by the quintic smoothstep, so the map's first and
   * second derivatives are continuous everywhere. The ratios are solved so every run end goes to its run end exactly: run `i` of length
   * `L` holds its own ratio `k_i` and loses `5 h / 32` of the difference to each neighbour across each of its windows,
   * `L' = k_i L + (k_(i-1) - k_i) 5 h_i / 32 + (k_(i+1) - k_i) 5 h_(i+1) / 32`, a tridiagonal system. A knot inside a window is carried by
   * the blended map, not by its run's tau alone; outside the windows the map is its run's linear carry at the solved ratio. Equal runs
   * return the shared identity.
   *
   * @param from The reference run ends, mm.
   * @param to The person's run ends, mm.
   * @param halves The half length of each interior run end's window on the reference path, mm: the turn's own half length.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The derivative is the two run ratios blended by `10 t^3 - 15 t^4 + 6 t^5`, whose first two derivatives vanish at both window ends; its integral is closed form, and the ratios follow from the run lengths by the Thomas sweep.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One solve at creation; each read finds its run or window and evaluates one polynomial.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Overlapping windows, mismatched runs and a nonpositive solved ratio (a map that would not be monotone) are refused; nothing is clamped.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear solve in the run count; constant work per read after a linear run search.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Equal runs share one identity; otherwise the solved ratios serve value and jet.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains the two run arrays, the halves and the ratios.
   */
  export function smooth(from: IRuns, to: IRuns, halves: readonly number[]): IMap {
    return humanPathRunsSmooth(from, to, halves);
  }

  /**
   * The polyline length through the path's centres, mm: the last centre's station by this module's definition.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Sums the straight segment lengths, the definition the limb law used for its last run end.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over the centres.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A path with fewer than two centres or a nonpositive length is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the centre count.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure sum coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one number and retains nothing.
   */
  export function length(centres: readonly V3[]): number {
    return humanPathRunsLength(centres);
  }

  /**
   * The path station nearest a point: a scan every millimetre from 0 to `to`, refined by 60 golden-section steps within the best
   * millimetre either side. A definition, not a tuned search: the limb law's `nearest`, which read f1's limb sites.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The station minimizing the path origin's distance to the point on [0, to], a unimodal refinement around the best millimetre.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan and one golden-section bracket.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The nearest station is read, never clamped to a path end.
   * @evidence contracts/development/implementation.md#efficient-algorithms ceil(to) + 1 axis reads for the scan and 120 for the refinement.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure query coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing beyond its scalar result.
   */
  export function nearest(axis: IAutoMovieViewAxis.IAxis, to: number, p: V3): number {
    return humanPathRunsNearest(axis, to, p);
  }

  /**
   * The run ends of a path: 0 at its first centre, the nearest approach to every interior centre, the polyline length at the last.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Each interior run end is the path station nearest its centre, the limb law's `joints`.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One `nearest` per interior centre.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Run ends that do not increase are refused, since tau is undefined on an empty run.
   * @evidence contracts/development/implementation.md#efficient-algorithms One scan of the path per interior centre.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one bounded array.
   */
  export function ends(axis: IAutoMovieViewAxis.IAxis, centres: readonly V3[]): number[] {
    return humanPathRunsEnds(axis, centres);
  }

  /**
   * A station's run and its normalized place in it: the run whose end it does not pass (the first run before the path, the last past
   * it) and `tau = (s - start) / (end - start)`.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The run index and tau of the limb law's `carry`.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One linear walk over the run ends.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than two ends are refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the run count.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure query coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns two numbers.
   */
  export function place(s: number, runs: IRuns): IPlace {
    return humanPathRunsPlace(s, runs);
  }

  /**
   * The material map from one path's runs to another's: each station keeps its run and its tau. Equal runs return the identity, which
   * gives back its input bit for bit, so a person at the reference's lengths keeps every reference station exactly.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Piecewise-linear by run, the limb law's accepted station law (#3151 step 2): a segment's length moves its far joint and the knots of its run follow by tau.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One closure over the two run arrays.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Unequal run counts and non-increasing runs are refused; no clamp or extrapolation policy other than the end runs' own linear maps.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear admission; each read is linear in the run count.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The identity case returns one shared identity closure instead of a reconstruction.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains copies of the two run arrays only.
   */
  export function map(from: IRuns, to: IRuns): (s: number) => number {
    return humanPathRunsMap(from, to);
  }

  /**
   * The integral of the quintic smoothstep turning from 0 to 1 over `[c - w, c + w]`, with its first two derivatives: 0 below the
   * window, `s - c` above it, C2 throughout; a window of 0 is the corner itself. A weighted sum of these draws a piecewise-linear function
   * with every corner rounded over its window, and moves nothing outside the windows of the corners it has passed.
   *
   * @param s The station, mm.
   * @param c The corner, mm.
   * @param w The window's half length, mm.
   * @returns `[value, first derivative, second derivative]`.
   */
  export function rounded(s: number, c: number, w: number): [number, number, number] {
    return humanPathRunsRounded(s, c, w);
  }

  /**
   * The material map whose move is each run's own ratio, piecewise linear in the reference's stations with every corner rounded over
   * its window (`rounded`). Unlike `smooth` it solves no ratio across the windows, so a run whose ends do not move keeps every station
   * exactly outside its windows; the price is that a corner's station lands within its window's rounding of its run end (at most
   * `w |k_i - k_(i-1)| / 2` off). Equal runs return the shared identity.
   *
   * @param from The reference run ends, mm, increasing.
   * @param to The person's run ends, mm, increasing.
   * @param halves The half window of each interior run end, mm.
   * @returns The map.
   */
  export function cornered(from: IRuns, to: IRuns, halves: readonly number[]): IMap {
    return humanPathRunsCornered(from, to, halves);
  }

  /** The identity station map, shared by every unchanged path: its input bit for bit, slope one, no bend. */
  export const identity = humanPathRunsIdentity;

  /**
   * The first station of `from + k step` (k = 0, 1, ...) not past `to` at which `read` is greatest (`pick` 1) or least (`pick` -1); a
   * later equal value does not replace an earlier one. A sampled definition of a site such as the widest calf girth.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The limb law's `extreme`, read at the same millimetre grid from the run's start so f1's sites are reproduced.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An absent (null) reading is never selected; a window without one reading is refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms (to - from) / step + 1 reads.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure scan coordinates no shared work.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing beyond its scalar result.
   */
  export function extreme(read: (s: number) => number | null, from: number, to: number, step: number, pick: 1 | -1): number {
    return humanPathRunsExtreme(read, from, to, step, pick);
  }
}
