import * as path from "node:path";

import type { AutoMovieHostBuild } from "../../build/AutoMovieHostBuild";
import type { ISourcePositions } from "./ISourcePositions";
import { createSourcePositions } from "./createSourcePositions";

/**
 * Write positions into the production's sources as Vite serves or bundles them.
 *
 * @param positions Writes them, for a command that also bundles the sources.
 */
export function createPositionPagePlugin(
  root: string,
  positions: ISourcePositions = createSourcePositions(root),
): AutoMovieHostBuild.IPositionPlugin {
  return {
    name: "automovie-positions",
    // Vite's own transform removes the types, which moves what follows them.
    enforce: "pre",
    transform(
      code: string,
      id: string,
    ): AutoMovieHostBuild.IPositionedSource | undefined {
      const written: string | undefined = positions(
        path.normalize(id.replace(/\?.*$/su, "")),
        (): string => code,
      );
      return written === undefined ? undefined : { code: written, map: null };
    },
  };
}
