import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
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

import type { IDressingWearer } from "./IDressingWearer";

/**
 * Draw a dressing only after the requested rest coverage has passed.
 *
 * On a wearer with a rig the picture is the model of this wearer, on whose skin the layers and
 * their solids hang, so that one pose moves all of them. Any other wearer is drawn as it stands.
 *
 * @param layers The declared layers, of which some may not be worn.
 * @param wearer The wearer that is drawn and moves. Without one all parts are fixed.
 */
export function dressingScene(
  id: string,
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  dressed: IAutoMovieModelProducts.IDressed,
  wearer?: IDressingWearer | null,
): IAutoMovieModel {
  const parts: IAutoMovieModelPart[] = wearer ? [...wearer.model.parts] : [];
  const materials: IAutoMovieMaterial[] = wearer
    ? [...wearer.model.materials]
    : [];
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
  if (!wearer)
    for (const [index, mesh] of dressed.body.entries())
      append(`body.${index}`, "body", mesh);
  for (const { id, cut, support, surface } of dressed.layers) {
    append(
      AutoMovieGeometryGarment.namePart(id),
      id,
      wearer ? wearer.hang(surface.mesh) : surface.mesh,
      layers.find((layer) => layer.id === id)!.color,
    );
    const solids = AutoMovieGeometryGarment.placeSolids(
      id,
      cut,
      surface.mesh.positions,
      support.fastened,
    );
    parts.push(...solids.parts.map((part, i): IAutoMovieModelPart => {
      const own: IAutoMovieModelPart = structuredClone(part);
      if (!wearer) return own;
      const mesh: IAutoMovieMesh = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry(own.geometry).mesh;
      const placed: IAutoMovieMesh = own.transform
        ? AutoMovieGeometryMeshBuildingOperations.transformMesh(mesh, own.transform) : mesh;
      return { ...own, transform: null, geometry: { type: "mesh", mesh: wearer.hang(placed, solids.carriers[i]!) } };
    }));
    materials.push(...structuredClone(solids.materials));
  }
  return {
    ...(wearer?.model ?? { origin: "generated", body: null, asset: null }),
    id,
    name: id,
    parts,
    materials,
  };
}
