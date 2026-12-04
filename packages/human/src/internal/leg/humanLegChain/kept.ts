import { AutoMovieEngineLoftContract } from "@automovie/engine";
import type { IAutoMovieLoftContract } from "@automovie/interface";

export function kept(
  producer: string,
  stations: readonly number[],
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): number[] {
  try {
    AutoMovieEngineLoftContract.stations(
      producer,
      stations,
      AutoMovieEngineLoftContract.LEAST_LAYER_GAP,
    );
    return [...stations];
  } catch (error) {
    diagnostics.push({
      producer,
      level: 2,
      contract: `layers rising at least ${AutoMovieEngineLoftContract.LEAST_LAYER_GAP} mm apart`,
      detail: error instanceof Error ? error.message : String(error),
    });
  }
  const top: number = stations[stations.length - 1]!;
  const out: number[] = [];
  for (const s of stations.slice(0, -1))
    if (
      out.length === 0 ||
      s - out[out.length - 1]! >= AutoMovieEngineLoftContract.LEAST_LAYER_GAP
    )
      out.push(s);
  while (
    out.length > 1 &&
    top - out[out.length - 1]! < AutoMovieEngineLoftContract.LEAST_LAYER_GAP
  )
    out.pop();
  out.push(top);
  return out;
}
