import {
  AutoMovieCoreViewAxis,
  AutoMovieCoreViewOutline,
  AutoMovieCoreViewOutlineRead,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieHumanHeadEarRidgeAxis,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Keep path points while a borrowed fork owns its entire initial plane.
 */
export function humanHeadEarRidgeAxisOf(
  name: string,
  points: AutoMovieVector3Tuple[],
  stations: number[],
  normal: AutoMovieVector3Tuple,
  ports: IAutoMovieHumanHeadEarRidge.IPorts,
): IAutoMovieHumanHeadEarRidgeAxis.IOfResult {
  function shared(i: number): IAutoMovieHumanHeadEarRidge.IPort | undefined {
    return i === 1 && typeof ports.start === "object"
      ? ports.start
      : i === points.length - 2 && typeof ports.end === "object"
        ? ports.end
        : undefined;
  }
  const span: number = stations.at(-1)! - stations[0]!;
  const coordinates: IAutoMovieHumanHeadEarRidge.IRidge["coordinates"] = [
    0, 1, 2,
  ].map((component: number): IAutoMovieViewOutline.IOutline => {
    const input: IAutoMovieViewPart.IOutline = {
      knots: stations.map(
        (station: number, i: number): IAutoMovieViewPart.IKnot => {
          const parent: IAutoMovieHumanHeadEarRidge.IPort | undefined =
            shared(i);
          return {
            site: `${name}.coordinate.${component}.${i}`,
            station,
            value: points[i]![component]!,
            ...(parent === undefined
              ? {}
              : {
                  jet: {
                    first: parent.originJet[0][component]! * span,
                    second: parent.originJet[1][component]! * span * span,
                  },
                }),
          };
        },
      ),
    };
    const preparedResult: IAutoMovieViewOutline.IResult =
      AutoMovieCoreViewOutline.create(input);
    if (!preparedResult.success)
      throw new Error(`Ear source path ${name}: ${humanResultReason(preparedResult)}`);
    return preparedResult.value;
  }) as IAutoMovieHumanHeadEarRidge.IRidge["coordinates"];
  const parent: IAutoMovieHumanHeadEarRidge.IPort | undefined =
    typeof ports.start === "object"
      ? ports.start
      : typeof ports.end === "object"
        ? ports.end
        : undefined;
  if (parent === undefined)
    return {
      coordinates,
      axis: AutoMovieCoreViewAxis.minimal(
        stations.map(
          (station: number, i: number): IAutoMovieViewAxis.IAxisKnot => ({
            station,
            point: points[i]!,
          }),
        ),
        normal,
        1,
      ),
    };
  const axis: IAutoMovieViewAxis.IAxis = {
    at: (station: number): IAutoMovieLoftSectionFrame => {
      const readings: IAutoMovieViewOutline.IReading[] = coordinates.map(
        (
          outline: IAutoMovieViewOutline.IOutline,
        ): IAutoMovieViewOutline.IReading => {
          const read = AutoMovieCoreViewOutlineRead.at(outline, station);
          if (!read.success || read.value.stationJet === null)
            throw new Error(`Ear source ${name} has no regular path frame`);
          return read.value;
        },
      );
      const tangent: [number, number, number] = readings.map(
        (read: IAutoMovieViewOutline.IReading): number => read.stationJet![0],
      ) as [number, number, number];
      const speed: number = Math.hypot(...tangent);
      if (speed <= 0 || Math.abs(speed) === Infinity)
        throw new Error(`Ear source ${name} has a singular path tangent`);
      const t: [number, number, number] = tangent.map(
        (value: number): number => value / speed,
      ) as [number, number, number];
      const dot: number = parent.frame.u.reduce(
        (sum: number, value: number, i: number): number =>
          sum + value * t[i]!,
        0,
      );
      const projected: [number, number, number] = parent.frame.u.map(
        (value: number, i: number): number => value - dot * t[i]!,
      ) as [number, number, number];
      const length: number = Math.hypot(...projected);
      if (length <= 0 || Math.abs(length) === Infinity)
        throw new Error(`Ear source ${name} has no projected fork normal`);
      const u: [number, number, number] = projected.map(
        (value: number): number => value / length,
      ) as [number, number, number];
      const v: [number, number, number] = [
        u[1] * t[2] - u[2] * t[1],
        u[2] * t[0] - u[0] * t[2],
        u[0] * t[1] - u[1] * t[0],
      ];
      return {
        origin: readings.map(
          (read: IAutoMovieViewOutline.IReading): number => read.value,
        ) as [number, number, number],
        u,
        v,
      };
    },
  };
  return { coordinates, axis };
}
