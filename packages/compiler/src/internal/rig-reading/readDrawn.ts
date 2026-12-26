import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDeclaration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IDrawnReader } from "./IDrawnReader";
import type { IMadeRig } from "./IMadeRig";

/**
 * Read how far each link of a declaration is drawn outside its solids, by the id of the
 * link, through caller-registered drawn-offset readers.
 *
 * Keeping drawn-offset measurement in its own record allows appearance edits to recompute
 * drawn offsets without rebuilding the rig itself.
 */
export function readDrawn(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
  rig: IMadeRig | null,
  readers: {
    readonly [Target in IAutoMovieDeclaration["type"]]?: IDrawnReader<Target>;
  },
): IAutoMovieStagingResult<Readonly<Record<string, number>>, Readonly<Record<string, number>>> {
  const { request } = context;
  const reader = Object.hasOwn(readers, key.target)
    ? readers[key.target] as IDrawnReader | undefined
    : undefined;
  if (rig === null || request === undefined || reader === undefined)
    return { success: true, value: {} };
  return reader(request, key, rig);
}
