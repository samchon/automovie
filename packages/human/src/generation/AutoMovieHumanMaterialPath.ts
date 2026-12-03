import { AutoMovieEngineViewAxisJet } from "@automovie/engine";
import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import { AutoMovieHumanPathRuns } from "./AutoMovieHumanPathRuns";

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
  export type IPath = {
    centres: readonly AutoMovieHumanPathRuns.V3[];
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
   *
   * @evidence contracts/development/implementation.md#principled-implementation Function composition with the chain rule for the 2-jet; no finite difference and no resampling of the path.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One identity branch, one frame read and one jet conversion.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A path without a jet keeps none rather than a made one; a singular base jet stays null; a map whose slope is not positive at the read station is refused, never clamped.
   * @evidence contracts/development/implementation.md#efficient-algorithms One map read and one base read per query, constant work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The identity map borrows the given path; the map's jet serves value and derivatives.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned path retains the given path and map only.
   * @evidence contracts/development/common.md#meaningful-documentation States the composition, its derivatives, the speed's meaning and the identity case.
   */
  export function create(axis: IAutoMovieViewAxis.IAxis, map: AutoMovieHumanPathRuns.IMap): IAutoMovieViewAxis.IAxis {
    if (map === AutoMovieHumanPathRuns.identity) return axis;
    const base: NonNullable<IAutoMovieViewAxis.IAxis["jet"]> | undefined = axis.jet;
    return {
      at: (station: number): IAutoMovieLoftSectionFrame => axis.at(map(station)),
      ...(base === undefined
        ? {}
        : {
            jet: (station: number, parameter?: IAutoMovieConstructionOutlineParameter): IAutoMovieViewAxisJet.IJet | null => {
              const [to, first, second]: [number, number, number] = map.jet(station);
              if (Math.abs(first) === Infinity || first <= 0 || Math.abs(second) === Infinity)
                throw new Error("material path: the map does not rise at station " + station);
              const reading: IAutoMovieViewAxisJet.IJet | null = base(to);
              if (reading === null) return null;
              const jet: IAutoMovieViewAxisJet.IJet = reading;
              function moved(key: "origin" | "u" | "v", order: 1 | 2): [number, number, number] {
                return [0, 1, 2].map((k: number): number =>
                  order === 1 ? jet.first[key][k]! * first : jet.second[key][k]! * first * first + jet.first[key][k]! * second,
                ) as [number, number, number];
              }
              return AutoMovieEngineViewAxisJet.parameter(
                {
                  value: jet.value,
                  first: { origin: moved("origin", 1), u: moved("u", 1), v: moved("v", 1) },
                  second: { origin: moved("origin", 2), u: moved("u", 2), v: moved("v", 2) },
                },
                parameter,
                station,
              );
            },
          }),
    };
  }

  /**
   * The material map of a jointed family from the reference's path to a person's: its run ends are the exact joints of each path
   * (`AutoMovieHumanPathRuns.joints`) and each interior end's blend window is the reference turn's own half length, the stretch the
   * joint already bends over. Paths whose joints are the same numbers give the shared identity.
   *
   * @param reference The reference path's centres and turn half lengths.
   * @param person The person's path: the same centres through the person's frames, with the turns' half lengths at the person.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A segment's length moves its far joint, its run's stations keep their place within the run and the next run translates (the limb law's station law, #3151 step 2), made twice differentiable across each turn.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Two joint readings handed to the one smooth map.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Unequal centre counts are refused; an inadmissible path and overlapping windows are refused by their owners.
   * @evidence contracts/development/implementation.md#efficient-algorithms Two path preparations and one tridiagonal solve, linear in the centres.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Equal joints share the identity map.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The map retains two run arrays, the windows and the solved ratios.
   * @evidence contracts/development/common.md#meaningful-documentation Names the run ends, the windows and the identity case.
   */
  export function map(
    reference: IPath,
    person: IPath,
    hold?: IHold,
  ): AutoMovieHumanPathRuns.IMap {
    if (reference.centres.length !== person.centres.length) throw new Error("material path: the two paths name different centres");
    const [from, to]: number[][] =
      reference.centres.length < 3
        ? [
            [0, AutoMovieHumanPathRuns.length(reference.centres)],
            [0, AutoMovieHumanPathRuns.length(person.centres)],
          ]
        : [
            AutoMovieHumanPathRuns.joints(reference.centres, reference.halves),
            AutoMovieHumanPathRuns.joints(person.centres, person.halves),
          ];
    const halves: readonly number[] = reference.centres.length < 3
      ? []
      : reference.halves;
    if (hold === undefined) return AutoMovieHumanPathRuns.smooth(from!, to!, halves);
    // A root may hold past interior run ends (the arm's, past its shoulder turn); those ends stand at the same stations on both
    // paths, since everything before the held end is the host's and does not move with the bone.
    const kept: number = from!.findIndex(
      (s: number, k: number): boolean => k > 0 && s > hold.station,
    );
    if (hold.station <= 0 || hold.window < 0 || kept < 1 || hold.station >= to![kept]!)
      throw new Error("material path: the held root must end inside the path on both paths");
    for (let k: number = 1; k < kept; ++k)
      if (Math.abs(from![k]! - to![k]!) > 1e-9 * Math.max(1, from![k]!))
        throw new Error("material path: a run end inside the held root moved: " + from![k] + " to " + to![k]);

    // The held root is a run of its own with the same end on both paths. Its map is cornered, not solved across the windows, so the
    // root keeps every station exactly up to its window: a solved map lends each run a little of its neighbours' ratios.
    return AutoMovieHumanPathRuns.cornered(
      [0, hold.station, ...from!.slice(kept)],
      [0, hold.station, ...to!.slice(kept)],
      [hold.window, ...halves.slice(kept - 1)],
    );
  }

  /**
   * A root the part's host owns: the stretch of the path from its first centre that keeps its stations when a bone past it changes
   * length. A limb's first centre is its joint centre, inside its host, while its skin begins at a rail on the host's
   * skin, a tenth of a metre down a thigh. The host places that rail (a split's end ring, a port's loop), so the run that stretches
   * with the bone starts past it: without this the rail's station is carried by the bone's ratio like any other, and a thigh 0.9 times
   * as long lifts the leg's first ring, 104 mm down the path, by 10.4 mm into the trunk's end.
   *
   * @evidence contracts/development/design.md#principled-representation The run end where the host's ownership stops and the half length over which the ratio turns to the bone's.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Two numbers, both read by `map`.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts The held stretch is a run with an exact end, not a clamp on the map.
   * @evidence contracts/development/common.md#meaningful-documentation States what is held, why and the measured case.
   */
  export interface IHold {
    /** The station where the held root ends, mm, inside the first run. */
    station: number;

    /** The blend window's half length about it, mm. */
    window: number;
  }
}
