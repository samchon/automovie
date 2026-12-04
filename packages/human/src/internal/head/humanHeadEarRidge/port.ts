import { AutoMovieEngineLoftSectionNative, AutoMovieEngineLoftViewRead, AutoMovieEngineLoftViewSource, AutoMovieEngineViewOutlineRead } from "@automovie/engine";
import type { IAutoMovieHumanHeadEarRidge, IAutoMovieLoftViewSource, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";

export function port(
  owner: IAutoMovieHumanHeadEarRidge.IRidge,
  site: string,
): IAutoMovieHumanHeadEarRidge.IPort {
  const knot: IAutoMovieViewPart.IKnot | undefined =
    owner.front.positive.knots.find(
      (k: IAutoMovieViewPart.IKnot): boolean => k.site === site,
    );
  if (knot === undefined)
    throw new Error(`Ear ridge ${owner.name} has no original port ${site}`);
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(owner);
  if (admitted === null || admitted.source === null)
    throw new Error(
      `Ear ridge ${owner.name} has no admitted original port field`,
    );
  const inputsResult = AutoMovieEngineLoftViewRead.values(
    admitted.source,
    knot.station,
  );
  if (!inputsResult.success)
    throw new Error(`Ear port ${site}: ${inputsResult.reason}`);
  const inputs = inputsResult.value;
  const jets = AutoMovieEngineLoftViewRead.jets(
    admitted.source,
    knot.station,
  );
  const coordinate: IAutoMovieViewOutline.IReading[] = owner.coordinates.map(
    (
      outline: IAutoMovieViewOutline.IOutline,
    ): IAutoMovieViewOutline.IReading => {
      const reading = AutoMovieEngineViewOutlineRead.at(outline, knot.station);
      if (!reading.success || reading.value.stationJet === null)
        throw new Error(
          `Ear port ${site} has no original coordinate2`,
        );
      return reading.value;
    },
  );
  return {
    site,
    owner,
    station: knot.station,
    source: admitted.source,
    inputs,
    jets: !jets.success ? null : jets.value,
    jetFailure: !jets.success ? jets.reason : null,
    frame: owner.axis.at(knot.station),
    originJet: [
      coordinate.map(
        (reading: IAutoMovieViewOutline.IReading): number =>
          reading.stationJet![0],
      ) as [number, number, number],
      coordinate.map(
        (reading: IAutoMovieViewOutline.IReading): number =>
          reading.stationJet![1],
      ) as [number, number, number],
    ],
    phase: AutoMovieEngineLoftSectionNative.phase(inputs),
  };
}
