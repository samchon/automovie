import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { prepareHumanSkinAppearance } from "../../../internal/skin-appearance/prepareHumanSkinAppearance";
import { settleHumanSkinFinish } from "../../../internal/skin-appearance/settleHumanSkinFinish";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureFinish } from "../IHumanCaptureFinish";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { mountHumanCaptureFinish } from "../mountHumanCaptureFinish";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanSkinPainter } from "../skin-appearance/IHumanSkinPainter";
import { tellHumanSkinStage } from "../tellHumanSkinStage";
import type { IHumanDressedMounts } from "./IHumanDressedMounts";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";

/**
 * Draw a person's own appearance in the underwear that the person wears, or in a sports set
 * where the person has none.
 *
 * The layers mount in this order on the private single-instance template: skin
 * pigment and irises, scalp hair and brows, lashes, then the garment. After
 * every placement the garment inspection refits the garment, the brows and
 * lashes are reposed on the drawn skin, and the garment's pieces are looked
 * up before the figure shows. Where an update fails the figure shows without the
 * garment, or with the brows or lashes as they last lay, and standard error names the
 * reason. Disposal runs in reverse. A failure while dressing releases the layers
 * already mounted and leaves the figure hidden.
 * The caller still disposes the instance.
 */
export function buildHumanDressedMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  mounts: IHumanDressedMounts,
  { appearance, pigmentation }: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">,
): IHumanCaptureActionScene {
  const { prepared, instance, root }: IHumanCaptureFigure = figure;
  root.visible = false;
  const readSource = prepareHumanDrawSource(mounts.textured?.sources);
  const settled: ReturnType<typeof settleHumanSkinFinish> = settleHumanSkinFinish(pigmentation, appearance?.skin);
  const paint: IHumanSkinPaint | undefined = mounts.textured === undefined
    ? prepareHumanSkinAppearance(prepared)(settled.pigmentation, settled.finish)
    : undefined;
  const layers: { dispose(): void }[] = [];

  function release(): void {
    const failures: unknown[] = [];
    while (layers.length !== 0)
      try {
      layers.pop()!.dispose(); } catch (error) {
      failures.push(error); }
    if (failures.length !== 0)
      throw new AggregateError(failures, "Dressed layer disposal failed.");
  }

  try {
    if (mounts.textured === undefined) {
      const skin: IHumanSkinPainter = mounts.paint(instance, prepared);
      layers.push(skin);
      skin.apply(paint);
    }
    const finish: IHumanCaptureFinish = mountHumanCaptureFinish(
      prepared,
      instance,
      appearance,
      mounts,
      readSource,
    );
    layers.push(finish);
    const clipped: number = mounts.textured?.clipped ?? paint?.clipped ?? 0;
    // The garment mounts last, with the action scene.
    tellHumanSkinStage(
      figure.person,
      clipped === 0 ? "dress" : `dress: ${clipped} colours clipped`,
      { done: layers.length, total: layers.length + 1 },
    );
    const garment = (
      ...args: Parameters<IHumanDressedMounts["garment"]>
    ): { update(): void; dispose(): void } => {
      const fitted: ReturnType<IHumanDressedMounts["garment"]> = mounts.garment(
        args[0],
        args[1],
        args[2],
        readSource,
      );
      return {
        update(): void {
          try {
            fitted.update();
          } finally {
            finish.update();
          }
        },
        dispose(): void {
          fitted.dispose();
        },
      };
    };
    return buildHumanUnderwearMatrix(
      {
        ...figure,
        dispose(): void {
          try {
            release();
          } finally {
            figure.dispose();
          }
        },
      },
      shots,
      garment,
      appearance?.underwear ?? AutoMovieArchetypeUnderwear.SPORTS,
      { mannequin: false },
    );
  } catch (error) {
    try {
      release();
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        "Dressing failed and released incompletely.",
      );
    }
    throw error;
  }
}
