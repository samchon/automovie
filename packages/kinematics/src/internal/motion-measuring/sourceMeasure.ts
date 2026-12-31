import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import { measureUnit } from "./measureUnit";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareTrack } from "./prepareTrack";
import { sourceComfort } from "./sourceComfort";
import { sourceCoordinate } from "./sourceCoordinate";
import { sourceCover } from "./sourceCover";
import { sourceEffort } from "./sourceEffort";
import { sourceLoad } from "./sourceLoad";
import { sourceOpen } from "./sourceOpen";
import { sourceParts } from "./sourceParts";
import { sourcePower } from "./sourcePower";
import { sourceSlip } from "./sourceSlip";
import { sourceSolids } from "./sourceSolids";
import { sourceSupport } from "./sourceSupport";
import { sourceSurfaces } from "./sourceSurfaces";
import { sourceTrack } from "./sourceTrack";
import { sourceTravel } from "./sourceTravel";
import { sourceVolume } from "./sourceVolume";

/**
 * Prepare one measure of a motion over an interval.
 *
 * @param question What is asked of it, or `null` for its values.
 * @param resolution How exact it is asked, in its own unit.
 * @returns `null` for a rate that no measure has: one of a rate of a rate, or one of
 * something that is neither metres nor degrees.
 */
export function sourceMeasure(
  context: IMeasureContext,
  reader: IMeasureReader,
  interval: IAutoMovieMotionInterval,
  question: IMeasureQuestion | null,
  resolution: number,
  sharedTrack?: ITrack,
): IMeasureSource | null {
  let [inner, rates]: [IMeasureReader, number] = [reader, 0];
  for (; inner.type === "rate"; ++rates) inner = inner.of;
  const unit: AutoMovieStagingUnit | null = measureUnit(
    context.staging,
    reader,
  );
  if (unit === null || rates > 2) return null;
  const order = rates as 0 | 1 | 2;
  const shortest: number = context.staging.staging.tolerance.time;
  const near: readonly [number, number] | null = question && [
    question.least?.from(interval.start)[0] ?? -Infinity,
    question.most?.from(interval.start)[0] ?? Infinity,
  ];
  switch (inner.type) {
    case "distance":
    case "angle":
    case "speed":
      return sourceTrack(
        sharedTrack ?? prepareTrack(context, inner.from, inner.to, interval),
        inner,
        order,
        unit,
        near,
        shortest,
        sharedTrack !== undefined,
      );
    case "direction":
      return inner.surfaces < 0
        ? sourceTrack(
            sharedTrack ?? inner.track ?? prepareTrack(context, inner.from, inner.to, interval, inner.along),
            inner,
            order,
            unit,
            near,
            shortest,
            sharedTrack !== undefined,
          )
        : sourceSurfaces(
            context,
            inner,
            order,
            unit,
            interval,
            near,
            resolution,
            shortest,
          );
    case "coordinate":
      return sourceCoordinate(context.motion, inner.use, interval, order, unit, context.ranges);
    case "slip":
      if (order === 2) return sourceOpen(unit, "a second rate of a slip");
      return sourceParts(context, inner.relation, unit, interval, (part) =>
        sourceSlip(context, part, order, unit, interval, resolution, shortest));
    case "travel":
      if (order === 2)
        return sourceOpen(unit, "a second rate of the way covered");
      return sourceTravel(
        context,
        inner.frame,
        inner.in,
        inner.since,
        order,
        unit,
        interval,
        resolution,
        shortest,
          sharedTrack,
      );
    case "solids":
      return order === 0
        ? inner.source ?? sourceSolids(context, inner.a, inner.b, inner.inside, interval)
        : sourceOpen(unit, "a rate of the distance of two solids");
    case "support":
      return order === 0
        ? sourceSupport(context, inner.bodies, interval, resolution, question)
        : sourceOpen(unit, "a rate of the support");
    case "load": {
      const { relation, part: along } = inner;
      const bearing: ReturnType<typeof prepareBearingMeasure> = prepareBearingMeasure(context);
      return sourceParts(context, relation, "N", interval, (part) =>
        sourceLoad(context, part, along, interval, bearing));
    }
    case "cover":
      return sourceCover(context, inner.of, inner.on, interval);
    case "volume":
      return sourceVolume(context, inner.of, inner.plane, interval);
    case "comfort":
      return sourceComfort(context, inner.body, inner.by, interval);
    case "effort":
      return sourceEffort(context, inner.use, interval);
    case "power":
      return sourcePower(context, inner.body, interval);
  }
}
