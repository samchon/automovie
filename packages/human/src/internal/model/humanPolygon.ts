import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanPolygonMesh } from "./humanPolygonMesh";
import type { humanRings } from "./humanRings";

/** Triangulate the same sections used for the display and collision drawing. */
export function humanPolygon(
  resolved: ReturnType<typeof humanRings>,
): IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  if (!resolved.success) return resolved;
  const parts: IAutoMovieModelPart[] = [];
  try {
    for (const module of resolved.value.modules)
      parts.push({
        id: module.bone, name: module.bone, material: null, attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: humanPolygonMesh(module) },
      });
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.polygon",
          "uncertain",
          ["observations"],
          "ordered nondegenerate ring sections",
          error instanceof Error
            ? error.message
            : "Cannot build the rest modules.",
        ),
      ],
    };
  }
  return {
    success: true,
    value: {
      id: "human",
      name: "human",
      origin: "generated",
      parts,
      materials: [],
      skeleton: null,
      body: null,
      asset: null,
    },
  };
}
