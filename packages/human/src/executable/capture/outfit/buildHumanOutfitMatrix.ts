import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { takeHumanProduct } from "../../takeHumanProduct";
import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "../IHumanCaptureSurveyScene";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import { tellHumanSkinStage } from "../tellHumanSkinStage";
import type { IHumanUnderwearMount } from "../underwear/IHumanUnderwearMount";
import { mountHumanDressingFit } from "../underwear/mountHumanDressingFit";
import { prepareHumanOutfitInspection } from "../underwear/prepareHumanOutfitInspection";
import { releaseHumanOutfit } from "../underwear/releaseHumanOutfit";
import { type HumanOutfit, declareHumanOutfit } from "./declareHumanOutfit";
import { prepareHumanOutfitFinish } from "./prepareHumanOutfitFinish";

/**
 * Fit one complete outfit and keep it on the person through every action.
 *
 * A placement checks the solved cloth and its finished drawing. Each camera
 * checks that the same opaque surfaces will be drawn before revealing the figure.
 *
 * @param headCircumference The person's measured head circumference in millimetres.
 */
export function buildHumanOutfitMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  anatomy: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
  headCircumference: number,
  readSource: ReturnType<typeof prepareHumanDrawSource> = prepareHumanDrawSource(),
  fps?: number,
): IHumanCaptureActionScene {
  const { person, prepared, instance, root }: IHumanCaptureFigure = figure;
  root.visible = false;
  const binding: ReturnType<typeof AutoMovieHumanGarmentWearer.prepare> = AutoMovieHumanGarmentWearer.prepare(prepared);
  if (!binding.success) throw new Error("Expected indexed wearer surface.", { cause: binding.errors });
  const taken: ReturnType<typeof binding.value.measure> = binding.value.measure();
  if (!taken.success) throw new Error("Cannot measure the wearer.", { cause: taken.errors });
  const { accepts, ...surface }: typeof binding.value.neutral = binding.value.neutral;
  const vertices: number[] = [];
  if (accepts) {
    for (let i: number = 0; i < surface.positions.length / 3; ++i) if (accepts(i)) vertices.push(i);
    if (!vertices.length) throw new Error("Missing garment surface.");
  }
  const wearer: IAutoMovieDressingSurface = { type: "surface", ...surface, ...(accepts ? { vertices } : {}) };
  const dressing: IAutoMovieDressing = declareHumanOutfit(wearer, taken.value, anatomy, outfit, headCircumference);
  if (!dressing.coverage?.regions.length) throw new Error(`Missing coverage for the ${outfit}.`);
  tellHumanSkinStage(person, `wear the ${outfit}`);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let finish: ReturnType<typeof prepareHumanOutfitFinish>;
  try {
    const layers: IAutoMovieModelProducts["layers"] = takeHumanProduct(
      `the worn ${outfit}`, compiler.model.product(dressing, { type: "layers" }), true,
    );
    if (!layers.length || layers.length !== dressing.layers.length ||
      layers.some(({ id }: IAutoMovieModelProducts.ILayer, i: number): boolean => id !== dressing.layers[i]!.id))
      throw new Error(`The worn ${outfit} needs every declared layer in order.`);
    const fit: IAutoMovieGarmentStretchFit = takeHumanProduct(
      `the fitted ${outfit}`, compiler.model.product(dressing, { type: "fit" }), true,
    );
    finish = prepareHumanOutfitFinish(wearer, dressing.coverage,
      layers.map(({ id, cut, support }: IAutoMovieModelProducts.ILayer): Parameters<typeof prepareHumanOutfitFinish>[2][number] => ({
        id, topology: cut.topology!, thickness: support.fabric.thickness,
      })), fit,
    );
  } finally {
    compiler.close();
  }
  const garment: IHumanUnderwearMount = mountHumanDressingFit(
    prepared, instance, (): IAutoMovieGarmentStretchFit => finish, readSource, true, { prefix: outfit, shade: finish.shade },
  );
  let inspection: ReturnType<typeof prepareHumanOutfitInspection> | undefined;
  function release(): void {
    releaseHumanOutfit([(): void => inspection?.dispose(), (): void => garment.dispose()]);
  }
  try {
    const names: string[] = finish.layers.map(({ name }: IAutoMovieGarmentStretchFit.ILayer): string => `${outfit}.${name}`);
    const guard: ReturnType<typeof prepareHumanOutfitInspection> =
      prepareHumanOutfitInspection(figure, names, undefined, garment.checkWearer, finish.additional);
    inspection = guard;
    const survey: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, shots, {
      ...(fps === undefined ? {} : { fps }),
      onPoseFaults(faults: ReturnType<typeof instance.applyPose>): void {
        throw new Error(`Unresolved pose for ${person} in the ${outfit}.`, { cause: faults });
      },
      onPlaced(action: IHumanCaptureAction): void {
        guard.cover(garment.update(), action.name);
      },
    });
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
        root.visible = true;
      },
      dispose(): void {
        if (disposed) return;
        disposed = true;
        root.visible = false;
        releaseHumanOutfit([release, (): void => figure.dispose()]);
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
