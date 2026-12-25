import * as path from "node:path";

import type { AutoMovieHostBuild } from "../../build/AutoMovieHostBuild";
import type { ISourcePositions } from "./ISourcePositions";
import { createSourcePositions } from "./createSourcePositions";

/** Write positions into the production's sources as Vite serves or bundles them. */
export function createPositionPagePlugin(
  root: string,
): AutoMovieHostBuild.IPositionPlugin {
  const positions: ISourcePositions = createSourcePositions(root);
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
