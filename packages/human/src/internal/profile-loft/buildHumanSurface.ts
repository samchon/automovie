import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "./HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "./IHumanSkinNode";
import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import type { IHumanSurface } from "./IHumanSurface";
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
  // Selecting every part can rebuild an equivalent ordered tree.
  if (matchHumanSides(assembly, HUMAN_SKIN_ASSEMBLY, "authored")) {
    const mesh = buildSharedHumanSurface(sketches, use === "deferNormals", phase, notes);
    if (onClearance) {
      const count = mesh.owners.length;
      onClearance(AutoMovieGeometryMeshCrossingQuery.prepareSelf({
        positions: Array.from(mesh.positions), indices: Array.from(mesh.indices), normals: null, uvs: null, skin: null,
        physicalVertices: {
          sources: [{ domain: "construction", id: 0, count }],
          vertices: Array.from({ length: count }, (_, i) => i),
        },
      }));
    }
    return mesh;
  }
  const surface = meshHumanSurface(assembly, sketches, use, "outer", accuracyMetres);
  notes?.push(...surface.notes);
  return surface;
}
