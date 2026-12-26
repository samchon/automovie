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
import { prepareHumanOutfitInspection } from "./prepareHumanOutfitInspection";
import { releaseHumanOutfit } from "./releaseHumanOutfit";

/**
 * Draw an opaque sports set on a private, single-instance figure.
 *
 * The set is refitted at each placement, during which the figure is hidden. A set that fits badly
 * is drawn as it lies. Where there is no lower garment, or the set cannot be mounted or refitted,
 * nobody is drawn. The figure's template belongs to this scene alone and is disposed with it.
 *
 * @param mannequin Whether every surface first becomes a matte clay, which keeps the
 *   deformation of its material. Otherwise the caller's paint stays.
 * @param follow What else follows the drawn skin at each placement, after the set.
 * @param required Keep the entire subject hidden until both garments cover the pose.
 * @param attachments The meshes added by the finish and the parents that carry them.
 * @throws Error naming the person, the pose and the garments that are missing, here and at a placement.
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
  const refit = (set: ReturnType<typeof mount>, pose: string): void => {
    if (!body?.matrixWorld.equals(instance.model.object.matrixWorld))
      throw new Error("The garment requires body vertices in model space.");
    const coverage: IAutoMovieGarmentStretchFit.IReport | void = set.update();
    if (inspection !== undefined) {
      inspection.cover(coverage, pose);
      return;
    }
    for (const name of names) {
      const piece: THREE.Object3D | undefined = instance.model.object.getObjectByName(name);
      if (!(piece instanceof THREE.Mesh) || !piece.visible ||
          !(piece.material instanceof THREE.Material) ||
          !piece.material.visible || piece.material.transparent || piece.material.opacity !== 1 ||
          !piece.geometry.getAttribute("position")?.count)
        throw new Error(`Missing an opaque garment surface ${name}.`);
    }
  };
  function failure(pose: string, error: unknown): Error {
    return new Error(`${figure.person} at ${pose}, ${names.join(", ")}: ${String(error)}`, { cause: error });
  }
  try {
    if (choice.bottom === "none" || (required && choice.top === "none"))
      throw new Error(`Missing ${choice.bottom === "none" ? "lower" : "upper"} garment.`);
    const worn: ReturnType<typeof mount> = mount(prepared, instance, choice);
    garment = worn;
    if (required) inspection = prepareHumanOutfitInspection(figure, names, attachments, worn.checkWearer);
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, shots, {
      onPlaced(action: IHumanCaptureAction): void {
        refit(worn, action.name);
        follow?.();
      },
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
          throw failure(action, error);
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
    throw failure(shots[0]?.action.name ?? "mount", error);
  }
}
