import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type {
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultFailure } from "../../result/humanResultFailure";
import type { HumanGlutealParentField } from "./HumanGlutealParentField";

/**
 * Retain the full original source, refusing unavailable direct fullness
 * explicitly.
 */
export function humanGlutealParentPrepare(part: IAutoMovieViewPart): IAutoMovieResult<HumanGlutealParentField> {
  const result: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (result === null)
    return humanResultFailure(
      `${part.name}: gluteal contact needs the actual prepared direct-fullness source.`,
    );
  if (result.source === null)
    return humanResultFailure(`${part.name}: ${JSON.stringify(result.diagnostics)}`);
  return { success: true, value: { part, source: result.source } };
}
