import type { IAutoMovieViewAxis } from "@automovie/interface";

import { humanMaterialPathCreate } from "../../../internal/kinematics/material-path/humanMaterialPathCreate";
import { humanMaterialPathMap } from "../../../internal/kinematics/material-path/humanMaterialPathMap";
import type { AutoMovieHumanPathRuns } from "./AutoMovieHumanPathRuns";

/**
 * A person's path read in the reference's material stations: the section of material station `s` stands where the person's path
 * puts its own station `m(s)`, `m` the material map that carries every station by its place within its run
 * (`AutoMovieHumanPathRuns.smooth`).
 *
 * This is how a segment length enters a family (the Human skill's Centres Before Curves, step 3). A family's knots, tips, relief
 * windows, rails, sites and scale profiles are all stations of one material coordinate, the reference's arclength; a longer bone does
 * not move any of those numbers, it stretches the stretch of path between its two joint centres that they are laid along. So a
 * length changes only the path, and every function of the station (the outlines, the fullness, a junction a port was calibrated on, a
 * scale profile's sites) keeps its own domain and its own continuity. The alternative, mapping every knot and window into the person's
 * arclength, leaves each consumer that holds a station of its own (a protected junction, a rail, a profile's anchor) reading another
 * section than its neighbour does.
 *
 * The path is no longer parameterized by arclength: its speed is `m'(s)`, the run's ratio. `m` is twice differentiable, so the
 * frame's 2-jet is exact by the chain rule and the lofted surface keeps the path's own continuity.
 */
export namespace AutoMovieHumanMaterialPath {
  /** Joint centres and turn half-lengths in millimetres. */
  export type IPath = {
    /** The joint centres the path runs through, mm. */
    centres: readonly AutoMovieHumanPathRuns.V3[];

    /** The half length of each interior turn's window, mm. */
    halves: readonly number[];
  };

  /**
   * The person's path in material stations.
   *
   * With `F` the path's frame as a function of its own station and `m` the map, `G(s) = F(m(s))`, so `G' = F' m'` and
   * `G'' = F'' m'^2 + F' m''` for the origin and both chart directions. A requested outline parameter converts that station jet once
   * through the engine's jet owner. The shared identity map returns the given path itself, so a person at the reference's lengths
   * reads the reference's path object and stays bit for bit.
   *
   * @param axis The person's path in its own stations, mm of arclength for a jointed path.
   * @param map The material map from the reference's stations to the person's, with its first two derivatives.
   */
  export function create(
    axis: IAutoMovieViewAxis.IAxis,
    map: AutoMovieHumanPathRuns.IMap,
  ): IAutoMovieViewAxis.IAxis {
    return humanMaterialPathCreate(axis, map);
  }

  /**
   * The material map of a jointed family from the reference's path to a person's: its run ends are the exact joints of each path
   * (`AutoMovieHumanPathRuns.joints`) and each interior end's blend window is the reference turn's own half length, the stretch the
   * joint already bends over. Paths whose joints are the same numbers give the shared identity.
   *
   * @param reference The reference path's centres and turn half lengths.
   * @param person The person's path: the same centres through the person's frames, with the turns' half lengths at the person.
   */
  export function map(
    reference: IPath,
    person: IPath,
    hold?: IHold,
  ): AutoMovieHumanPathRuns.IMap {
    return humanMaterialPathMap(reference, person, hold);
  }

  /**
   * A root the part's host owns: the stretch of the path from its first centre that keeps its stations when a bone past it changes
   * length. A limb's first centre is its joint centre, inside its host, while its skin begins at a rail on the host's
   * skin, a tenth of a metre down a thigh. The host places that rail (a split's end ring, a port's loop), so the run that stretches
   * with the bone starts past it: without this the rail's station is carried by the bone's ratio like any other, and a thigh 0.9 times
   * as long lifts the leg's first ring, 104 mm down the path, by 10.4 mm into the trunk's end.
   */
  export interface IHold {
    /** The station where the held root ends, mm, inside the first run. */
    station: number;

    /** The blend window's half length about it, mm. */
    window: number;
  }
}
