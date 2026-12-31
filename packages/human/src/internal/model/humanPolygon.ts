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
import { passHumanFindings } from "./passHumanFindings";

type Bands = Pick<IAutoMovieModel, "parts">;

/**
 * Triangulate the same sections used for the display and collision drawing.
 *
 * @param solids Solids that were built from the same sections. Their hulls serve the drawing too.
 */
export function humanPolygon(
  resolved: ReturnType<typeof humanRings>,
  solids: readonly { readonly shapes: readonly IAutoMoviePhysicalShape[] }[] = [],
): IAutoMovieResult<Bands, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, Bands | null> {
  if (resolved.value === null) return passHumanFindings<never>(resolved, null);
  const parts: IAutoMovieModelPart[] = [];
  const errors: ReturnType<typeof humanFinding>[] = [];
  const shapes: ReadonlyMap<string, IAutoMoviePhysicalShape> = new Map(
    solids.flatMap((solid) =>
      solid.shapes.map((shape): [string, IAutoMoviePhysicalShape] => [
        shape.id,
        shape,
      ]),
    ),
  );
  for (const module of resolved.value.modules) {
    try {
      parts.push({
        id: module.bone, name: module.bone, material: null, attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: humanPolygonMesh(module, (id) => shapes.get(id)) },
      });
    } catch (error) {
      errors.push(humanFinding(
        "human.polygon", "uncertain", ["observations"], "ordered nondegenerate ring sections",
        `Cannot build the band on ${module.bone}: ${error instanceof Error ? error.message : "invalid section"}`,
        module.bone,
      ));
    }
  }
  return passHumanFindings<Bands>(resolved, parts.length ? { parts } : null,
    errors.length ? { success: false, value: null, errors } : undefined);
}
