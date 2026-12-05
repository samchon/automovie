import type {
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionPortLoop,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanJoinLoopAddress } from "../internal/attachment/join-loop/humanJoinLoopAddress";
import { humanJoinLoopCreate } from "../internal/attachment/join-loop/humanJoinLoopCreate";

/**
 * The loop of a part that stands on a host's side, generated for the person: both skins cut by the surface that divides them.
 *
 * Where a part leaves a host's side (the arm at the armscye, the breast on the chest, the auricle's plate at its root), the two
 * families are fitted either side of one dividing surface: on its own side each wall is skin, past it each is a closure nobody sees.
 * The curve the two parts meet on is therefore the surface's trace on the skin, read twice: on the part's chart as the station at
 * which each of its station lines passes the surface, and on the host's chart as the shares of a port loop
 * (`AutoMovieHumanSkinCutLoop.shares`). The crossing of the two fitted walls is not that curve: past the surface each wall is free,
 * and measured on f1's shoulder the walls' crossing jumped between arm stations 74 and 119 over the cap.
 *
 * The loop is handed to the engine as `IAutoMovieConstructionPort.ILoop` on the host's chart, the declared contact of a shared-loop
 * join (`IAutoMovieConstructionJoin.loop`), with the two chart points a point seed names and the largest distance between the two
 * skins on it, which is what the join's tolerance has to admit.
 */
export namespace AutoMovieHumanJoinLoop {
  /**
   * The generated contact.
   *
   * @evidence contracts/development/design.md#principled-representation The loop as the engine admits it, the two chart points a point seed names, and the two readings the join's tolerance and an inspection need.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Each member is read by the figure's join or by the pre-check tool.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts The gap is reported, never folded into the loop.
   * @evidence contracts/development/common.md#meaningful-documentation Members state charts and units.
   */
  export interface IContact {
    /** The loop on the host's chart, `count` shares about its own centre. */
    loop: IAutoMovieConstructionPortLoop;

    /** The part's chart point at clock 0: station in metres and phase in radians. */
    part: IAutoMovieConstructionChartPoint;

    /** The host's chart point at clock 0: station in metres and phase in radians. */
    host: IAutoMovieConstructionChartPoint;

    /** The largest distance between the part's skin on the surface and the host's skin at the same chart address, mm. */
    gap: number;

    /** The loop's station on the part's path at each part phase read, mm. */
    stations: number[];
  }

  /**
   * A world point's address on a part's chart: the station at which the point lies in the path's section plane, mm, and its polar
   * angle in that station's frame, rad.
   *
   * The section plane's normal is `v x u` (`AutoMovieEngineLoftFrame`), and a point `d` ahead of a section along it lies about `d` of
   * station ahead, so the first step is that distance and lands on a straight path; round a turn the distance to the plane is
   * brought to zero by the secant through the last two stations, which does not depend on how tight the turn is (stepped by the
   * distance alone, a made turn whose tightest radius is 1.6 times the point's distance had not landed in 64 steps).
   *
   * @param part The part whose chart is read.
   * @param domain The part's stations, mm.
   * @param p The point, mm.
   * @param guess The station the search starts at.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The secant method on the signed distance to the section plane, started by one step of that distance; the phase is read in the found station's own frame.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One loop, one frame a step, one reader of the distance.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No straight-path premise and no nearest-sample search; a point the steps do not reach, or one past the part's stations, is refused with the station it stopped at.
   * @evidence contracts/development/implementation.md#efficient-algorithms One frame a step; one or two steps on a straight path, at most `ADDRESS_STEPS`.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work A caller walking a curve passes the last station as the next guess.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns two numbers.
   * @evidence contracts/development/common.md#meaningful-documentation States units, the premise of convergence and the refusal.
   */
  export function address(part: IAutoMovieViewPart, domain: readonly [number, number], p: readonly number[], guess: number): [number, number] {
    return humanJoinLoopAddress(part, domain, p, guess);
  }

  /**
   * Generate the contact of a part on a host.
   *
   * @param host The host's complete source; every point of the part's cut stands inside its path's radius of curvature.
   * @param part The part's complete source on the stored side (+Z), carried inward past the surface.
   * @param count The join's column count: the loop's shares.
   * @param side The dividing surface, mm: positive on the part's side, zero on it.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Each part station line is walked for the one place it passes the surface and bisected; each point is given its address on the host's chart (the station whose section plane holds it, found by stepping along the path by the point's distance ahead of the plane, and its polar angle in that station's frame); the loop's centre and half extents are those addresses' centroid and extents; its shares are the host's own skin cut by the surface along each column's ray (`AutoMovieHumanSkinCutLoop.shares`), so the loop lies on the surface at every column and is interpolated nowhere.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Cut the part, address the host, cut the host.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No stored loop, landmark or person enters and nothing is faired; a point with no address on the host, a station line that passes the surface more or less than once, a loop that is not star-shaped about its centre and a ray without a crossing are refused with their numbers.
   * @evidence contracts/development/implementation.md#efficient-algorithms 360 station lines of at most the part's length in half millimetres with 40 bisections, and `count` rays of 256 steps with at most 60 bisections; no loft and no mesh.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Both source readers are prepared once and serve every read.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns plain numbers; the readers die with the call.
   * @evidence contracts/development/common.md#meaningful-documentation States the inputs' premises, the units and each refusal.
   */
  export function create(host: IAutoMovieViewPart, part: IAutoMovieViewPart, count: number, side: (p: readonly number[]) => number): IContact {
    return humanJoinLoopCreate(host, part, count, side);
  }
}
