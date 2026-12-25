import { AutoMovieGeometryGarment, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/**
 * Publish a static dressing only after the requested rest coverage has passed.
 *
 * @param layers The declared layers, of which some may not be worn.
 */
export function dressingScene(
  id: string,
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  dressed: IAutoMovieModelProducts.IDressed,
): IAutoMovieModel {
  const parts: IAutoMovieModelPart[] = [];
  const materials: IAutoMovieMaterial[] = [];
  function append(
    key: string,
    name: string,
    mesh: IAutoMovieMesh,
    swatch?: string,
  ): void {
    const draw: IAutoMovieMesh = structuredClone(mesh);
    if (swatch !== undefined) {
      const { r, g, b }: IAutoMovieColor = AutoMovieGeometryMath.srgbHexToLinearColor(
        swatch,
      );
      const colors: number[] = new Array<number>(draw.positions.length);
      for (let i: number = 0; i < colors.length; i += 3) {
        colors[i] = r;
        colors[i + 1] = g;
        colors[i + 2] = b;
      }
      draw.colors = colors;
    }
    parts.push({
      id: key,
      name,
      geometry: { type: "mesh", mesh: draw },
      material: null,
      attachedBone: null,
      transform: null,
    });
  }
  for (const [index, mesh] of dressed.body.entries())
    append(`body.${index}`, "body", mesh);
  for (const { id, cut, support, surface } of dressed.layers) {
    append(AutoMovieGeometryGarment.namePart(id), id, surface.mesh, layers.find((layer) => layer.id === id)!.color);
    const solids = AutoMovieGeometryGarment.placeSolids(id, cut, surface.mesh.positions, support.fastened);
    parts.push(...structuredClone(solids.parts));
    materials.push(...structuredClone(solids.materials));
  }
  return {
    id,
    name: id,
    origin: "generated",
    parts,
    materials,
    body: null,
    asset: null,
  };
}
