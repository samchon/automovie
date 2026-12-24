import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IComparedRow } from "./IComparedRow";
import type { IMeasuringScene } from "./IMeasuringScene";
import type { ISolidGap } from "./ISolidGap";
import type { StatementAsk } from "./StatementAsk";
import { boundSolids } from "./boundSolids";
import { readSolids } from "./readSolids";
import { refuseMeasured } from "./refuseMeasured";

/** One row for each pair of solids that a statement names and whose distance is known. */
export function measureSolids(
  scene: IMeasuringScene,
  { asked, tolerance }: Extract<StatementAsk, { readonly type: "solids" }>,
  statement: number,
): IAutoMovieStagingResult<readonly IComparedRow[]> {
  const { solids } = scene;
  if (solids === null)
    return refuseMeasured(
      statement, "unsupported", "Solids of both bodies", "The statement asks for a distance of solids, and no solids were given.",
      "Prepare the solids that the statement names, and hand them on.",
    );
  const numbers: readonly number[] = solids.pairs.flatMap((one, number: number): readonly number[] => (one.statement === statement ? [number] : []));
  const read: IAutoMovieStagingResult<readonly ISolidGap[]> = readSolids(scene, solids, numbers, null);
  if (!read.success) return read;
  return {
    success: true,
    value: boundSolids(read.value.filter(({ exact }) => exact), (pair: number): number => solids.pairs[pair]!.pair.gap, asked, 0, tolerance),
  };
}
