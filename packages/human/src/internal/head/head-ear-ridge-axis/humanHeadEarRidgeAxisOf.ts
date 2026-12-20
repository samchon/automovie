import {
  AutoMovieGeometryViewAxis,
  AutoMovieGeometryViewAxisJet,
  AutoMovieGeometryViewHermite,
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieHumanHeadEarRidgeAxis,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewHermite,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanJetCross } from "../../jet/humanJetCross";
import { humanJetDot } from "../../jet/humanJetDot";
import { humanJetFirst } from "../../jet/humanJetFirst";
import { humanJetSecond } from "../../jet/humanJetSecond";
import { humanJetUnit } from "../../jet/humanJetUnit";
import { humanJetValue } from "../../jet/humanJetValue";
import { humanJetVc } from "../../jet/humanJetVc";
import { humanJetVmul } from "../../jet/humanJetVmul";
import { humanJetVsub } from "../../jet/humanJetVsub";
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
      AutoMovieGeometryViewOutline.create(input);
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
      axis: AutoMovieGeometryViewAxis.minimal(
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
  function readPath(station: number): IAutoMovieViewOutline.IReading[] {
    return coordinates.map(
      (
        outline: IAutoMovieViewOutline.IOutline,
      ): IAutoMovieViewOutline.IReading => {
        const read = AutoMovieGeometryViewOutlineRead.at(outline, station);
        if (!read.success || read.value.stationJet === null)
          throw new Error(`Ear source ${name} has no regular path frame`);
        return read.value;
      },
    );
  }
  const reference: AutoMovieVector3Jet2 = humanJetVc(parent.frame.u);
  // A shared fork authors a derivative at its port on all three coordinates.
  // Their interpolation parameter is the physical path station.
  const curves: IAutoMovieViewHermite.ICurve[] = coordinates.map(
    (outline: IAutoMovieViewOutline.IOutline): IAutoMovieViewHermite.ICurve => {
      if (outline.hermite === undefined || outline.parameter !== undefined)
        throw new Error(`Ear source ${name} lacks a station Hermite fork path`);
      return outline.hermite;
    },
  );
  const axis: IAutoMovieViewAxis.IAxis = {
    at: (station: number): IAutoMovieLoftSectionFrame => {
      const readings: IAutoMovieViewOutline.IReading[] = readPath(station);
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
    jet(
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null {
      // The frame depends on the path tangent. Its second derivative
      // therefore needs the third derivative of the active quintic span.
      const rows: [number, number, number, number][] = curves.map(
        (
          curve: IAutoMovieViewHermite.ICurve,
        ): [number, number, number, number] =>
          AutoMovieGeometryViewHermite.readThroughThird(curve, station),
      );
      const origin: AutoMovieVector3Jet2 = rows.map(
        ([value, first, second]): AutoMovieScalarJet2 => [value, first, second],
      ) as AutoMovieVector3Jet2;
      const path: AutoMovieVector3Jet2 = rows.map(
        ([, first, second, third]): AutoMovieScalarJet2 => [first, second, third],
      ) as AutoMovieVector3Jet2;
      const tangent: AutoMovieVector3Jet2 = humanJetUnit(path);
      const u: AutoMovieVector3Jet2 = humanJetUnit(
        humanJetVsub(reference, humanJetVmul(tangent, humanJetDot(reference, tangent))),
      );
      const v: AutoMovieVector3Jet2 = humanJetCross(u, tangent);
      if (!u.every((row: AutoMovieScalarJet2): boolean => row.every(Number.isFinite)) ||
          !v.every((row: AutoMovieScalarJet2): boolean => row.every(Number.isFinite))) return null;
      return AutoMovieGeometryViewAxisJet.parameter({
        value: { origin: humanJetValue(origin), u: humanJetValue(u), v: humanJetValue(v) },
        first: { origin: humanJetFirst(origin), u: humanJetFirst(u), v: humanJetFirst(v) },
        second: { origin: humanJetSecond(origin), u: humanJetSecond(u), v: humanJetSecond(v) },
      }, parameter, station);
    },
  };
  return { coordinates, axis };
}
