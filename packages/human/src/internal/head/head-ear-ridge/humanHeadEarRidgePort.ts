import {
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import type {
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieLoftViewSource,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Publish one complete regular fork from the identical authored ridge.
 *
 * @param owner The identical original ridge and coordinate sources.
 * @param site Named regular fork station.
 * @returns Whole native family, frame and actual available derivatives.
 */
export function humanHeadEarRidgePort(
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
    AutoMovieGeometryLoftViewSource.create(owner);
  if (admitted === null || !admitted.success)
    throw new Error(
      `Ear ridge ${owner.name} has no admitted original port field`,
    );
  const inputsResult = AutoMovieGeometryLoftViewRead.values(
    admitted.value,
    knot.station,
  );
  if (!inputsResult.success)
    throw new Error(`Ear port ${site}: ${humanResultReason(inputsResult)}`);
  const inputs = inputsResult.value;
  const jets = AutoMovieGeometryLoftViewRead.jets(admitted.value, knot.station);
  const coordinate: IAutoMovieViewOutline.IReading[] = owner.coordinates.map(
    (
      outline: IAutoMovieViewOutline.IOutline,
    ): IAutoMovieViewOutline.IReading => {
      const reading = AutoMovieGeometryViewOutlineRead.at(outline, knot.station);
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
    source: admitted.value,
    inputs,
    jets: !jets.success ? null : jets.value,
    jetFailure: !jets.success ? humanResultReason(jets) : null,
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
    phase: humanCalibratedSection(AutoMovieCoreLoftSectionNative.phase(inputs)),
  };
}
