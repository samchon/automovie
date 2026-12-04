import { AutoMovieEngineViewAxisJet } from "@automovie/engine";
import type { IAutoMovieConstructionOutlineParameter, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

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
