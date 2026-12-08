import { AutoMovieEngineViewAxisJet } from "@automovie/engine";
import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsIdentity } from "../path-runs/humanPathRunsIdentity";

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
export function humanMaterialPathCreate(axis: IAutoMovieViewAxis.IAxis, map: AutoMovieHumanPathRuns.IMap): IAutoMovieViewAxis.IAxis {
  if (map === humanPathRunsIdentity) return axis;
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
