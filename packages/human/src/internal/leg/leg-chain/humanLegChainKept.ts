import { AutoMovieEngineLoftContract } from "@automovie/engine";
import type { IAutoMovieLoftContract } from "@automovie/interface";

/**
 * The stations that keep the layer contract: each at least the least layer
 * gap over the last one kept. When the list breaks it, the broken
 * rows are left out and the contract's message is recorded once.
 *
 * @param producer The chain, for the message.
 * @param stations The placed stations, mm.
 * @param diagnostics The list a broken contract is recorded in.
 */
export function humanLegChainKept(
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
