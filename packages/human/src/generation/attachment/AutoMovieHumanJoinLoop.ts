import type {
  IAutoMovieConstructionChartPoint,
  IAutoMovieConstructionPortLoop,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanJoinLoopAddress } from "../../internal/attachment/join-loop/humanJoinLoopAddress";
import { humanJoinLoopCreate } from "../../internal/attachment/join-loop/humanJoinLoopCreate";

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
   * The section plane's normal is `v x u` (`AutoMovieGeometryLoftFrame`), and a point `d` ahead of a section along it lies about `d` of
   * station ahead, so the first step is that distance and lands on a straight path; round a turn the distance to the plane is
   * brought to zero by the secant through the last two stations, which does not depend on how tight the turn is (stepped by the
   * distance alone, a made turn whose tightest radius is 1.6 times the point's distance had not landed in 64 steps).
   *
   * @param part The part whose chart is read.
   * @param domain The part's stations, mm.
   * @param p The point, mm.
   * @param guess The station the search starts at.
   */
  export function address(
    part: IAutoMovieViewPart,
    domain: readonly [number, number],
    p: readonly number[],
    guess: number,
  ): [number, number] {
    return humanJoinLoopAddress(part, domain, p, guess);
  }

  /**
   * Generate the contact of a part on a host.
   *
   * @param host The host's complete source; every point of the part's cut stands inside its path's radius of curvature.
   * @param part The part's complete source on the stored side (+Z), carried inward past the surface.
   * @param count The join's column count: the loop's shares.
   * @param side The dividing surface, mm: positive on the part's side, zero on it.
   */
  export function create(
    host: IAutoMovieViewPart,
    part: IAutoMovieViewPart,
    count: number,
    side: (p: readonly number[]) => number,
  ): IContact {
    return humanJoinLoopCreate(host, part, count, side);
  }
}
