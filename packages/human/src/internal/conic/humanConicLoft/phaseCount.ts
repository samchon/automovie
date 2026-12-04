import type { IAutoMovieHumanConicLoft, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanLoftStations } from "../../../lofting/AutoMovieHumanLoftStations";

export function phaseCount(
  family: Pick<
    IAutoMovieHumanConicLoft.IFamily,
    "pitch" | "phase" | "reliefs"
  >,
  girth: number,
): number {
  const finest: number = Math.min(
    family.phase ?? Infinity,
    ...(family.reliefs ?? []).map(
      (relief: IAutoMovieLoftRelief): number =>
        (relief.phases.end - relief.phases.start) / (relief.columns - 3),
    ),
  );
  return Math.max(
    48,
    8 *
      Math.ceil(
        Math.max(
          girth / (family.pitch ?? AutoMovieHumanLoftStations.BODY_PITCH_MM),
          (2 * Math.PI) / finest,
        ) / 8,
      ),
  );
}
