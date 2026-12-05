import { AutoMovieEngineConstruction } from "@automovie/engine";
import type { IAutoMovieConstructionRealization, IAutoMovieHumanF1 } from "@automovie/interface";
import { createHumanF1Eyeballs } from "../../head/f1-eye-construction/createHumanF1Eyeballs";

/**
 * Generate the independent globes for the orbital pockets that the skin
 * construction published in this assembly's pose.
 *
 * @param placed Assembly used to declare the skin.
 * @param joins The skin construction's published joins.
 * @param chord Mesh chord tolerance, metres.
 * @returns Closed globe pieces for the admitted pockets.
 */
export function humanF1EyePieces(
  placed: IAutoMovieHumanF1.IAssembly,
  joins: IAutoMovieConstructionRealization.IRealization["joins"],
  chord: number = 0.001,
): IAutoMovieHumanF1.IPiece[] {
  const joined: Set<string> = new Set(joins.map(({ name }) => name));
  if (!joined.has("cut.eye.pocket") && !joined.has("cut.eye.pocket.mirror"))
    return [];
  const pieces: IAutoMovieHumanF1.IPiece[] = [];
  for (const globe of createHumanF1Eyeballs(placed)) {
    if (!joined.has(globe.name.replace("eye.globe", "cut.eye.pocket")))
      continue;
    const eye: IAutoMovieConstructionRealization.IRealization =
      AutoMovieEngineConstruction.realize(
        {
          name: globe.name,
          root: { type: "source", name: globe.name, source: globe.name },
        },
        { chord, sources: new Map([[globe.name, globe]]) },
      );
    pieces.push({
      name: globe.name,
      positions: Array.from(eye.mesh.positions),
      indices: Array.from(eye.mesh.indices),
      diagnostics: eye.diagnostics.map(
        ({ node, contract, detail }): string => `${node} (${contract}): ${detail}`,
      ),
    });
  }
  return pieces;
}
