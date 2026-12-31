import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshBuildingOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IDressingWearer } from "./IDressingWearer";
import { dressingFinding } from "./dressingFinding";

/**
 * Draw a dressing only after the requested rest coverage has passed.
 *
 * On a wearer with a rig the picture is the model of this wearer, on whose skin the layers and
 * their solids hang, so that one pose moves all of them. Any other wearer is drawn as it stands.
 *
 * @param layers The declared layers, of which some may not be worn.
 * @param wearer The wearer that is drawn and moves. Without one all parts are fixed.
 * @param tell Takes warnings for omitted solids and for attachments that miss the fitted stance.
 */
export function dressingScene(
  id: string,
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
  dressed: IAutoMovieModelProducts.IDressed,
  wearer?: IDressingWearer | null,
  tell?: (
    warning: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  ) => void,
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
  // Keep the first declaration of each layer, including when an earlier
  // fit was omitted or the drawing order differs from declaration order.
  const ordinals = new Map<string, number>();
  let next = 0;
  for (const { id, cut, support, surface } of dressed.layers) {
    while (next < layers.length && !ordinals.has(id)) {
      const name = layers[next]!.id;
      if (!ordinals.has(name)) ordinals.set(name, next);
      ++next;
    }
    const index = ordinals.get(id)!;
    const key = AutoMovieGeometryGarment.namePart(id);
    function hang(item: string, mesh: IAutoMovieMesh, anchor?: IAutoMovieVector3): IAutoMovieMesh {
      if (!wearer) return mesh;
      const { short, ...draw } = wearer.hang(mesh, anchor);
      if (short !== undefined && short > 0)
        tell?.({
          ...dressingFinding(
            "human.scene",
            "undecided",
            ["layers", index, "garment"],
            "a skin attachment that recovers the fitting stance",
            `The skin compresses at the attachment of ${item}. Its greatest displacement from the fitted stance is ${short * 1000} mm.`,
            item,
          ),
          severity: "warning",
        });
      return draw;
    }
    append(key, id, hang(key, surface.mesh), layers[index]!.color);
    if (!cut.solids?.length) continue;
    // The picture has one placing of the cloth. Poses of the wearer move its solids by their skin.
    const solids = AutoMovieGeometryGarment.placeSolids(
      id,
      cut,
      surface.mesh.positions,
      support.fastened,
    );
    for (const { solid, site, reason } of solids.omitted)
      tell?.({
        ...dressingFinding(
          "human.scene",
          reason === "missing" ? "reference" : "undecided",
          ["layers", index, "garment"],
          reason === "missing"
            ? `the site ${site} on the sewn cloth`
            : `a fit in which the site ${site} is not folded to nothing`,
          `The solid ${solid} has no place on this cloth and is not drawn.`,
          solid,
        ),
        severity: "warning",
      });
    parts.push(...solids.parts.map((part, i): IAutoMovieModelPart => {
      const own: IAutoMovieModelPart = structuredClone(part);
      if (!wearer) return own;
      const mesh: IAutoMovieMesh = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry(own.geometry).mesh;
      const placed: IAutoMovieMesh = own.transform
        ? AutoMovieGeometryMeshBuildingOperations.transformMesh(mesh, own.transform) : mesh;
      return { ...own, transform: null, geometry: { type: "mesh", mesh: hang(own.id, placed, solids.carriers[i]!) } };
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
