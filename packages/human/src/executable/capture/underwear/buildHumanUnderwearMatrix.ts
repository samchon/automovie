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
import { mountHumanCaptureLayer } from "../mountHumanCaptureLayer";

/**
 * Draw an opaque sports set on a private, single-instance figure.
 *
 * The set is refitted at each placement, during which the figure is hidden. Where the set cannot
 * be mounted or refitted the person is drawn without it, and standard error names the reason. The
 * figure's template belongs to this scene alone and is disposed with it.
 *
 * @param mannequin Whether every surface first becomes a matte clay, which keeps the
 *   deformation of its material. Otherwise the caller's paint stays.
 * @param follow What else follows the drawn skin at each placement, after the set.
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
  { mannequin, follow }: { readonly mannequin: boolean; readonly follow?: () => void },
): IHumanCaptureActionScene {
  const { root, instance, prepared }: IHumanCaptureFigure = figure;
  root.visible = false;
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (mannequin) instance.model.object.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const material: unknown = object.material;
    if (!(material instanceof THREE.MeshStandardMaterial)) {
      console.error(`The surface ${object.name} keeps its own material, which cannot become clay.`);
      return;
    }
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
  const garment: ReturnType<typeof mount> | undefined = names.length === 0
    ? undefined
    : mountHumanCaptureLayer("the garments", () => mount(prepared, instance, choice));
  const pieceOf = (name: string): THREE.Object3D | undefined => instance.model.object.getObjectByName(name);
  const refit = (set: ReturnType<typeof mount>): void => {
    try {
      if (!body?.matrixWorld.equals(instance.model.object.matrixWorld))
        throw new Error("The garment requires body vertices in model space.");
      set.update();
    } catch (error) {
      // The cloth would hang where the last pose had it.
      for (const name of names) {
        const piece: THREE.Object3D | undefined = pieceOf(name);
        if (piece !== undefined) piece.visible = false;
      }
      console.error("The person is drawn without the garments, which could not be fitted to the pose:", error);
      return;
    }
    for (const name of names) {
      const piece: THREE.Object3D | undefined = pieceOf(name);
      if (!(piece instanceof THREE.Mesh) || !piece.visible ||
          !(piece.material instanceof THREE.Material) ||
          !piece.material.visible || piece.material.transparent || piece.material.opacity !== 1 ||
          !piece.geometry.getAttribute("position")?.count)
        console.error(`The person is drawn without an opaque garment surface ${name}.`);
    }
  };
  const onPlaced = (): void => {
    if (garment !== undefined) refit(garment);
    follow?.();
  };
  try {
    const matrix: IHumanCaptureActionScene = buildHumanCaptureSurvey(figure, shots, { onPlaced });
    let disposed: boolean = false;
    return {
      ...matrix,
      async seek(seconds: number): Promise<void> {
        if (disposed) throw new Error("Disposed garment inspection.");
        root.visible = false;
        try {
          await matrix.seek(seconds);
        } finally {
          if (!disposed) root.visible = true;
        }
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        try {
          garment?.dispose();
        } finally {
          figure.dispose();
        }
      },
    };
  } catch (error) {
    garment?.dispose();
    throw error;
  }
}
