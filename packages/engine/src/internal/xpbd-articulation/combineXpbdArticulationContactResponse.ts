import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

/** Add the solved row responses and retain each patch's contact impulses. */
export function combineXpbdArticulationContactResponse(
  base: AutoMovieEngineXpbdArticulation.IResponse,
  responses: readonly AutoMovieEngineXpbdArticulation.IResponse[],
  x: readonly number[],
  set: AutoMovieEngineXpbdArticulation.ISet,
): AutoMovieEngineXpbdArticulation.IHeld {
  const records: AutoMovieEngineXpbdArticulation.IRecord[] = [];
  for (const patch of set.patches) {
    for (const r of patch.normals)
      records.push({
        contact: set.rows[r]!.contact,
        normal: true,
        impulse: x[r]!,
      });
    records.push({
      contact: set.rows[patch.tangents[0]!]!.contact,
      normal: false,
      impulse: Math.hypot(x[patch.tangents[0]!]!, x[patch.tangents[1]!]!),
    });
  }
  const response: AutoMovieEngineXpbdArticulation.IResponse = {
    change: base.change.map((change: number[], i: number): number[] =>
      change.map((value: number, m: number): number => {
        let sum: number = value;
        responses.forEach(
          (
            each: AutoMovieEngineXpbdArticulation.IResponse,
            s: number,
          ): void => {
            sum += x[s]! * each.change[i]![m]!;
          },
        );
        return sum;
      }),
    ),
    rates: base.rates.map((rates: number[], e: number): number[] =>
      rates.map((value: number, a: number): number => {
        let sum: number = value;
        responses.forEach(
          (
            each: AutoMovieEngineXpbdArticulation.IResponse,
            s: number,
          ): void => {
            sum += x[s]! * each.rates[e]![a]!;
          },
        );
        return sum;
      }),
    ),
  };
  return { response, records };
}
