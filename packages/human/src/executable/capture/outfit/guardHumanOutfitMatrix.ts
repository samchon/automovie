import type * as THREE from "three";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanUnderwearMount } from "../underwear/IHumanUnderwearMount";
import { prepareHumanOutfitInspection } from "../underwear/prepareHumanOutfitInspection";
import { releaseHumanOutfit } from "../underwear/releaseHumanOutfit";
import type { HumanOutfit } from "./declareHumanOutfit";

/**
 * Keep the figure hidden until the mounted diagnostic has finished its placement
 * and the inspection has checked every garment in the chosen camera.
 *
 * A light reference leaves the figure hidden even after a successful placement.
 */
export function guardHumanOutfitMatrix(
  figure: IHumanCaptureFigure,
  outfit: HumanOutfit,
  garment: IHumanUnderwearMount,
  names: readonly string[],
  additional: readonly { readonly name: string }[],
  mount: (covered: IHumanCaptureFigure) => IHumanCaptureActionScene,
  attachments?: ReadonlyMap<THREE.Mesh, THREE.Object3D | null>,
): IHumanCaptureActionScene {
  const { root, person, instance } = figure;
  root.visible = false;
  let inspection: ReturnType<typeof prepareHumanOutfitInspection> | undefined;
  function release(): void {
    releaseHumanOutfit([(): void => inspection?.dispose(), (): void => garment.dispose()]);
  }
  try {
    let reference: THREE.Mesh | undefined;
    const guard: ReturnType<typeof prepareHumanOutfitInspection> =
      prepareHumanOutfitInspection(figure, names, attachments, garment.checkWearer, additional, () => reference);
    inspection = guard;
    const covered: IHumanCaptureFigure = {
      ...figure,
      showReference(probe): void {
        reference = probe;
      },
      checkPlacement(action: IHumanCaptureAction, faults: ReturnType<typeof instance.applyPose>): void {
        if (faults.length)
          throw new Error(`Unresolved pose for ${person} in the ${outfit}.`, { cause: faults });
        figure.phase?.(`check ${outfit} coverage at ${action.name}`);
        guard.cover(garment.update(), action.name);
      },
    };
    const survey: IHumanCaptureActionScene = mount(covered);
    let disposed: boolean = false;
    let generation: number = 0;
    return {
      ...survey,
      async seek(seconds: number): Promise<void> {
        if (disposed) throw new Error("Disposed outfit survey.");
        root.visible = false;
        const seeking: number = ++generation;
        await survey.seek(seconds);
        if (disposed || generation !== seeking) return;
        guard.check();
        root.visible = reference === undefined;
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        releaseHumanOutfit([release, (): void => survey.dispose()]);
      },
    };
  } catch (error) {
    try {
      release();
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], "Outfit mount and cleanup failed.");
    }
    throw error;
  }
}
