import {
  AutoMovieGeometryConstructionPortCurve,
  AutoMovieGeometryNaturalSpline,
} from "@automovie/geometry";
import { AutoMovieCoreLoftViewFullSource } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplitBand,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type {
  IAutoMovieHumanF1NativeRoot,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeRoot";
import { humanCalibratedValue } from "../../result/humanCalibratedValue";
import { readHumanRootLevels } from "../root-level/readHumanRootLevels";

/** Original source controls and exact existing operator correspondence, prepared once without lofting. */
export function humanF1NativeRootLawCalibrate(
  input: IAutoMovieHumanF1NativeRoot.IOriginal,
): IAutoMovieHumanF1NativeRoot.ICalibration {
  if (input.count < 4 || input.rails.length === 0)
    throw new Error(
      "complete original root clock/rail required: " + input.name,
    );
  const parentReader: IAutoMovieLoftViewFullSource.IReader =
    humanCalibratedValue(AutoMovieCoreLoftViewFullSource.create(input.parent));
  const childReader: IAutoMovieLoftViewFullSource.IReader =
    humanCalibratedValue(AutoMovieCoreLoftViewFullSource.create(input.child));
  const charts: [number, number][] =
    AutoMovieGeometryConstructionPortCurve.chart(input.loop, input.count).addresses;
  const parent: AutoMovieVector3Tuple[] = charts.map(
    ([s, t]: [number, number]): AutoMovieVector3Tuple =>
      humanCalibratedValue(parentReader.point(s, t)),
  );
  const childRail: (phase: number) => number =
    input.rails.length === 1
      ? (): number => input.rails[0]!
      : AutoMovieGeometryNaturalSpline.periodic([...input.rails]);
  const side: IAutoMovieConstructionSplitBand.ISide = {
    surface: surface(input.child.name, childReader),
    station: input.rails[0]!,
    into: 1,
    along: (
      phase: number,
    ): ReturnType<NonNullable<IAutoMovieConstructionSplitBand.ISide["along"]>> => ({
      success: true,
      value: childRail(phase),
    }),
  };
  const phasesResult: ReturnType<typeof AutoMovieGeometryConstructionPortCurve.correspondence> = AutoMovieGeometryConstructionPortCurve.correspondence(
    side,
    parent,
    input.correspondence,
  );
  if (!phasesResult.success)
    throw new AggregateError(phasesResult.errors, input.name + ": original correspondence", { cause: phasesResult });
  const phases: number[] = phasesResult.value;
  const child: AutoMovieVector3Tuple[] = phases.map(
    (phase: number): AutoMovieVector3Tuple =>
      humanCalibratedValue(childReader.point(childRail(phase), phase)),
  );
  const level: IAutoMovieHumanF1NativeRoot.ILevelOriginal =
    readHumanRootLevels(input, parentReader, charts, parent);
  return {
    input,
    charts,
    parent,
    child,
    childPhases: phases,
    childRail,
    level,
  };
}

const turn: number = 2 * Math.PI;

/**
 * Direct complete native source adapter used only by the existing original clock calculation.
 */
function surface(
  name: string,
  reader: IAutoMovieLoftViewFullSource.IReader,
): IAutoMovieSolidSurface {
  return {
    name,
    period: turn,
    orientation: 1,
    domain: [...reader.domain],
    point: reader.point,
    jet: reader.jet,
  };
}
