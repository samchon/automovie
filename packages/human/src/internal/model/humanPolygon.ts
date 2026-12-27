import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanPolygonMesh } from "./humanPolygonMesh";
import type { humanRings } from "./humanRings";

/**
 * Triangulate the same sections used for the display and collision drawing.
 *
 * @param solids Solids that were built from the same sections. Their hulls serve the drawing too.
 */
export function humanPolygon(
  resolved: ReturnType<typeof humanRings>,
  solids: readonly { readonly shapes: readonly IAutoMoviePhysicalShape[] }[] = [],
): IAutoMovieResult<IAutoMovieModel, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  if (!resolved.success) return resolved;
  const parts: IAutoMovieModelPart[] = [];
  const shapes: ReadonlyMap<string, IAutoMoviePhysicalShape> = new Map(
    solids.flatMap((solid) =>
      solid.shapes.map((shape): [string, IAutoMoviePhysicalShape] => [
        shape.id,
        shape,
      ]),
    ),
  );
  try {
    for (const module of resolved.value.modules)
      parts.push({
        id: module.bone, name: module.bone, material: null, attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: humanPolygonMesh(module, (id) => shapes.get(id)) },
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
      body: null,
      asset: null,
    },
  };
}
