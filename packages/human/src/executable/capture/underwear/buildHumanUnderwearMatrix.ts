import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";

/**
 * Draw an opaque sports set on a private, single-instance figure.
 *
 * The set is refitted at each placement, and the figure stays hidden until every chosen garment
 * lies on it. The figure's template belongs to this scene alone and is disposed with it.
 *
 * @param mannequin Whether every surface first becomes a matte clay, which keeps the
 *   deformation of its material. Otherwise the caller's paint stays.
 */
export function buildHumanUnderwearMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  mount: (
    prepared: IAutoMovieHumanPreparedSkin,
    instance: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => { update(): void; dispose(): void },
  choice: Readonly<IAutoMovieHumanUnderwear>,
  { mannequin }: { readonly mannequin: boolean },
): IHumanCaptureActionScene {
  const { root, instance, prepared }: IHumanCaptureFigure = figure;
  root.visible = false;
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof THREE.SkinnedMesh))
    throw new Error("A posed body mesh is required for the garment inspection.");
  if (mannequin) instance.model.object.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const material: unknown = object.material;
    if (!(material instanceof THREE.MeshStandardMaterial))
      throw new Error("Expected a physical mannequin surface.");
    material.color.setHex(0xb9bec4);
    material.emissive.setHex(0);
    material.vertexColors = false;
    material.roughness = 1;
    material.metalness = 0;
    material.map = null;
    if (material instanceof THREE.MeshPhysicalMaterial)
      material.transmission = 0;
    material.needsUpdate = true;
  });
  const names: readonly string[] = [choice.top, choice.bottom].filter((name) => name !== "none").map((name) => `underwear.${name}`);
  const garment: ReturnType<typeof mount> = names.length === 0
    ? { update: (): void => {}, dispose: (): void => {} }
    : mount(prepared, instance, choice);
  const onPlaced = (): void => {
    if (!body.matrixWorld.equals(instance.model.object.matrixWorld))
      throw new Error("The garment requires body vertices in model space.");
    garment.update();
    for (const name of names) {
      const piece: THREE.Object3D | undefined = instance.model.object.getObjectByName(name);
      if (!(piece instanceof THREE.Mesh) || !piece.visible ||
          !(piece.material instanceof THREE.Material) ||
          !piece.material.visible || piece.material.transparent || piece.material.opacity !== 1 ||
          !piece.geometry.getAttribute("position")?.count)
        throw new Error(`Missing opaque garment surface ${name}.`);
    }
  };
  try {
    const matrix: IHumanCaptureActionScene = buildHumanCaptureSurvey(figure, shots, { onPlaced });
    let disposed: boolean = false;
    return {
      ...matrix,
      async seek(seconds: number): Promise<void> {
        if (disposed) throw new Error("Disposed garment inspection.");
        root.visible = false;
        await matrix.seek(seconds);
        if (!disposed) root.visible = true;
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        try {
          garment.dispose();
        } finally {
          figure.dispose();
        }
      },
    };
  } catch (error) {
    garment.dispose();
    throw error;
  }
}
