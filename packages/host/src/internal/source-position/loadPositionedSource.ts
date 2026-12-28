import { readFileSync } from "node:fs";
import type { LoadFnOutput, LoadHookContext } from "node:module";

import type { createProductionModuleFormats } from "../production/imports/createProductionModuleFormats";
import type { ISourcePositions } from "./ISourcePositions";

/**
 * Give Node a production's source with its positions. Returns undefined for a
 * source that gets none, which the next hook then loads.
 *
 * The authored source is given even where another hook would compile it, since
 * a compiled one has other lines. Node can run it, for positions are written
 * only into a source that is JavaScript once its types are removed.
 *
 * @param formatOf Names the formats for all sources of one loader.
 */
export function loadPositionedSource(
  positions: ISourcePositions,
  formatOf: ReturnType<typeof createProductionModuleFormats>,
  file: string,
  context: Pick<LoadHookContext, "format">,
): LoadFnOutput | undefined {
  const source: string | undefined = positions(file, (): string =>
    readFileSync(file, "utf8"),
  );
  if (source === undefined) return undefined;
  const format: LoadFnOutput["format"] =
    formatOf(file) ?? context.format;
  // Without a format, Node's own load tells it by the syntax.
  if (
    format === undefined ||
    format === null ||
    (file.endsWith("ts") && !format.endsWith("-typescript"))
  )
    return undefined;
  return { format, source, shortCircuit: true };
}
