import { AutoMovieEngineLoftSectionNative, AutoMovieEngineLoftViewRead } from "@automovie/engine";
import type { IAutoMovieHumanFootSource } from "@automovie/interface";

export function at(
  owner: IAutoMovieHumanFootSource.ISource,
  station: number,
): IAutoMovieHumanFootSource.IStation {
  if (owner.region !== undefined) return owner.region.at(station);
  if (owner.field === undefined)
    throw new Error("A direct original contact has no prepared native field");
  const valuesResult = AutoMovieEngineLoftViewRead.values(
    owner.field,
    station,
  );
  if (!valuesResult.success) throw new Error(valuesResult.reason);
  const values = valuesResult.value;
  const jets = AutoMovieEngineLoftViewRead.jets(owner.field, station);
  return {
    phase: AutoMovieEngineLoftSectionNative.phase(values),
    jet:
      !jets.success ? null : AutoMovieEngineLoftSectionNative.jet(jets.value),
    unavailable: !jets.success ? jets.reason : null,
  };
}
