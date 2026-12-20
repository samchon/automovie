import { AutoMovieGeometryLoftViewSource } from "@automovie/geometry";
import type {
  IAutoMovieHumanFootSource,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";

/**
 * Prepare the actual direct source once; generic girth and failed sources
 * remain failures.
 */
export function humanFootSourcePrepare(
  part: IAutoMovieViewPart,
): IAutoMovieHumanFootSource.IComplete {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieGeometryLoftViewSource.create(part);
  if (prepared === null)
    throw new Error(`${part.name}: direct original fullness is unavailable`);
  if (!prepared.success)
    throw new Error(`${part.name}: ${humanResultReason(prepared)}`);
  return { part, field: prepared.value };
}
