import {
  AutoMovieGeometryLoftViewRead,
  AutoMovieGeometryLoftViewSource,
} from "@automovie/geometry";
import type { IAutoMovieViewPart } from "@automovie/interface";

import type { AutoMovieHumanNativeCalipers } from "../../../generation/body/surface/AutoMovieHumanNativeCalipers";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Read a declared caliper on its actual native source and owned domain.
 */
export function humanNativeCalipersRead(
  part: IAutoMovieViewPart,
  station: number,
): IReadResult {
  if (station < part.stations[0]! || station > part.stations.at(-1)!)
    throw new Error(
      part.name +
        " caliper site " +
        station +
        " is outside its actual source domain",
    );
  const prepared = AutoMovieGeometryLoftViewSource.create(part);
  if (prepared === null || !prepared.success)
    throw new Error("native caliper source unavailable: " + part.name);
  const valuesResult = AutoMovieGeometryLoftViewRead.values(
    prepared.value,
    station,
  );
  if (!valuesResult.success) throw new Error(humanResultReason(valuesResult));
  const values = valuesResult.value;
  return {
    depth: values.extents[0]! + values.extents[2]!,
    breadth: values.extents[1]! + values.extents[3]!,
  };
}

type IReadResult = AutoMovieHumanNativeCalipers.IReadResult;
