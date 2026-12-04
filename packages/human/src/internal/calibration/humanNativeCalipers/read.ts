import { AutoMovieEngineLoftViewRead, AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { IAutoMovieViewPart } from "@automovie/interface";
import type { AutoMovieHumanNativeCalipers } from "../../../generation/AutoMovieHumanNativeCalipers";

export function read(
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
  const prepared = AutoMovieEngineLoftViewSource.create(part);
  if (prepared === null || prepared.source === null)
    throw new Error("native caliper source unavailable: " + part.name);
  const valuesResult = AutoMovieEngineLoftViewRead.values(
    prepared.source,
    station,
  );
  if (!valuesResult.success) throw new Error(valuesResult.reason);
  const values = valuesResult.value;
  return {
    depth: values.extents[0]! + values.extents[2]!,
    breadth: values.extents[1]! + values.extents[3]!,
  };
}

type IReadResult = AutoMovieHumanNativeCalipers.IReadResult;
