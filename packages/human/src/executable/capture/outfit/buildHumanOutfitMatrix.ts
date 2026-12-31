import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { takeHumanProduct } from "../../takeHumanProduct";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanUnderwearMount } from "../underwear/IHumanUnderwearMount";
import { mountHumanDressingFit } from "../underwear/mountHumanDressingFit";
import { type HumanOutfit, declareHumanOutfit } from "./declareHumanOutfit";
import { guardHumanOutfitMatrix } from "./guardHumanOutfitMatrix";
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
  shots: readonly IHumanCaptureShot[] | ((covered: IHumanCaptureFigure) => IHumanCaptureActionScene),
  anatomy: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
  headCircumference: number,
  readSource: ReturnType<typeof prepareHumanDrawSource> = prepareHumanDrawSource(),
  fps?: number,
  attachments?: ReadonlyMap<THREE.Mesh, THREE.Object3D | null>,
): IHumanCaptureActionScene {
  const { phase, prepared, instance, root }: IHumanCaptureFigure = figure;
  root.visible = false;
  phase?.(`measure for ${outfit}`);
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
  phase?.(`compile ${outfit} layers`);
  // Each layer can start a separate solve. A cached query starts no work.
  let cuts: number = 0;
  let solves: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    observe({ type, name }): void {
      if (type !== "execute") return;
      if (name === "garment.cut") phase?.(`cut ${outfit} layer ${++cuts}`);
      if (name === "human.bearing") phase?.(`prepare ${outfit} bearing surface`);
      if (name === "human.worn") phase?.(`solve ${outfit} layer ${++solves}`);
    },
  });
  let finish: ReturnType<typeof prepareHumanOutfitFinish>;
  try {
    const layers: IAutoMovieModelProducts["layers"] = takeHumanProduct(
      `the worn ${outfit}`, compiler.model.product(dressing, { type: "layers" }), true,
    );
    if (!layers.length || layers.length !== dressing.layers.length ||
      layers.some(({ id }: IAutoMovieModelProducts.ILayer, i: number): boolean => id !== dressing.layers[i]!.id))
      throw new Error(`The worn ${outfit} needs every declared layer in order.`);
    phase?.(`fit ${outfit}`);
    const fit: IAutoMovieGarmentStretchFit = takeHumanProduct(
      `the fitted ${outfit}`, compiler.model.product(dressing, { type: "fit" }), true,
    );
    phase?.(`finish ${outfit} surfaces`);
    finish = prepareHumanOutfitFinish(wearer, dressing.coverage,
      layers.map(({ id, cut, support }: IAutoMovieModelProducts.ILayer): Parameters<typeof prepareHumanOutfitFinish>[2][number] => ({
        id, topology: cut.topology!, thickness: support.fabric.thickness,
      })), fit,
    );
  } finally {
    compiler.close();
  }
  const names: string[] = finish.layers.map(({ name }: IAutoMovieGarmentStretchFit.ILayer): string => `${outfit}.${name}`);
  phase?.(`mount ${outfit}`);
  const garment: IHumanUnderwearMount = mountHumanDressingFit(
    prepared, instance, (): IAutoMovieGarmentStretchFit => finish, readSource, true, { prefix: outfit, shade: finish.shade },
  );
  return guardHumanOutfitMatrix(
    figure, outfit, garment, names, finish.additional,
    typeof shots === "function" ? shots : (covered) =>
      buildHumanCaptureSurvey(covered, shots, fps === undefined ? {} : { fps }),
    attachments,
  );
}
