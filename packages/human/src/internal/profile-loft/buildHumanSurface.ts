import type { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "./HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";
import { matchHumanSides } from "./matchHumanSides";
import { meshHumanSurface } from "./meshHumanSurface";
import { buildSharedHumanSurface } from "./shared-topology/buildSharedHumanSurface";

/** Keep the connected outer skin of the assembled person and report every discarded sheet. */
export function buildHumanSurface(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use?: undefined,
  accuracyMetres?: number,
  phase?: (name: string) => void,
  onClearance?: (inspect: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>) => void,
  notes?: IAutoMovieConstructionDiagnostic[],
): IHumanSurface;
export function buildHumanSurface(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use: "deferNormals",
  accuracyMetres?: number,
  phase?: (name: string) => void,
  onClearance?: (inspect: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>) => void,
  notes?: IAutoMovieConstructionDiagnostic[],
): Omit<IHumanSurface, "normals">;
export function buildHumanSurface(
  assembly: IHumanSkinNode,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  use?: "deferNormals",
  accuracyMetres?: number,
  phase?: (name: string) => void,
  onClearance?: (inspect: ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>) => void,
  notes?: IAutoMovieConstructionDiagnostic[],
): Omit<IHumanSurface, "normals"> {
  // Selecting every part rebuilds the nodes of the same ordered tree.
  // Its seams, paired margins and chart addresses must survive the copy.
  if (matchHumanSides(assembly, HUMAN_SKIN_ASSEMBLY, "authored")) {
    return {
      ...buildSharedHumanSurface(
        sketches, use === "deferNormals", undefined, undefined, accuracyMetres, phase, onClearance, notes,
      ),
      pairedLipMargins: true,
    };
  }
  return keepOuterSkin(meshHumanSurface(assembly, sketches, use));
}
