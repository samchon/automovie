import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "../IHumanCaptureSurveyScene";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { mountHumanCaptureLayer } from "../mountHumanCaptureLayer";
import { prepareHumanOutfitInspection } from "./prepareHumanOutfitInspection";
import { releaseHumanOutfit } from "./releaseHumanOutfit";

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
 * @param required Keep the entire subject hidden until both garments cover the pose.
 * @param attachments The meshes added by the finish and the parents that carry them.
 */
export function buildHumanUnderwearMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  mount: (
    prepared: IAutoMovieHumanPreparedSkin,
    instance: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => {
    update(): IAutoMovieGarmentStretchFit.IReport | void;
    readonly checkWearer?: () => void;
    dispose(): void;
  },
  choice: Readonly<IAutoMovieHumanUnderwear>,
  { mannequin, follow, required = false, attachments }: {
    readonly mannequin: boolean;
    readonly follow?: () => void;
    readonly required?: boolean;
    readonly attachments?: ReadonlyMap<THREE.Mesh, THREE.Object3D | null>;
  },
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
  let garment: ReturnType<typeof mount> | undefined;
  let inspection: ReturnType<typeof prepareHumanOutfitInspection> | undefined;
  const pieceOf = (name: string): THREE.Object3D | undefined => instance.model.object.getObjectByName(name);
  const refit = (set: ReturnType<typeof mount>, pose: string): void => {
    try {
      if (!body?.matrixWorld.equals(instance.model.object.matrixWorld))
        throw new Error("The garment requires body vertices in model space.");
      const coverage: IAutoMovieGarmentStretchFit.IReport | void = set.update();
      if (inspection !== undefined) {
        inspection.cover(coverage, pose);
        return;
      }
    } catch (error) {
      // The cloth would hang where the last pose had it.
      for (const name of names) {
        const piece: THREE.Object3D | undefined = pieceOf(name);
        if (piece !== undefined) piece.visible = false;
      }
      if (required) throw error;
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
  const onPlaced = (action: IHumanCaptureAction): void => {
    if (garment !== undefined) refit(garment, action.name);
    follow?.();
  };
  function failure(pose: string, error: unknown): Error {
    return new Error(`${figure.person} at ${pose}, ${names.join(", ")}: ${String(error)}`, { cause: error });
  }
  try {
    if (required) {
      if (choice.top === "none" || choice.bottom === "none")
        throw new Error(`Missing ${choice.top === "none" ? "upper" : "lower"} garment.`);
      garment = mount(prepared, instance, choice);
      inspection = prepareHumanOutfitInspection(figure, names, attachments, garment.checkWearer);
    } else if (names.length !== 0)
      garment = mountHumanCaptureLayer("the garments", () => mount(prepared, instance, choice));
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, shots, {
      onPlaced,
      onPoseFaults(faults): void {
        if (required)
          throw new Error(`Unresolved pose: ${faults.map((fault) =>
            fault.reason === "root" ? "root" : `${fault.coordinate.of} (${fault.reason})`).join(", ")}.`, { cause: faults });
        console.error("The garment follows an adjusted pose:", faults);
      },
    });
    let disposed: boolean = false;
    let generation: number = 0;
    return {
      ...matrix,
      async seek(seconds: number): Promise<void> {
        if (disposed) throw new Error("Disposed garment inspection.");
        const seeking: number = ++generation;
        root.visible = false;
        // The survey selects the action synchronously. A newer request can
        // change shown() while this continuation waits to report a failure.
        const placement = matrix.seek(seconds);
        const action = matrix.shown().action.name;
        try {
          await placement;
          if (disposed || generation !== seeking) return;
          inspection?.check();
          root.visible = true;
        } catch (error) {
          if (required) throw failure(action, error);
          throw error;
        }
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        releaseHumanOutfit([
          () => inspection?.dispose(),
          () => garment?.dispose(),
          () => figure.dispose(),
        ]);
      },
    };
  } catch (error) {
    try {
      releaseHumanOutfit([() => inspection?.dispose(), () => garment?.dispose()]);
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], `Outfit mount and cleanup failed: ${String(error)}`);
    }
    if (required) throw failure(shots[0]?.action.name ?? "mount", error);
    throw error;
  }
}
