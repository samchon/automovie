import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import * as THREE from "three";

import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { prepareHumanSkinAppearance } from "../../../internal/skin-appearance/prepareHumanSkinAppearance";
import { settleHumanSkinFinish } from "../../../internal/skin-appearance/settleHumanSkinFinish";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureFinish } from "../IHumanCaptureFinish";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import { mountHumanCaptureFinish } from "../mountHumanCaptureFinish";
import { mountHumanCaptureLayer } from "../mountHumanCaptureLayer";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanSkinPainter } from "../skin-appearance/IHumanSkinPainter";
import { tellHumanSkinStage } from "../tellHumanSkinStage";
import type { IHumanDressedMounts } from "./IHumanDressedMounts";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";
import { releaseHumanOutfit } from "./releaseHumanOutfit";

/**
 * Draw a person's own appearance in the underwear that the person wears, or in a sports set
 * where the person has none.
 *
 * The layers mount in this order on the private single-instance template: skin
 * pigment and irises, scalp hair and brows, lashes, then the garment. After
 * every placement the garment inspection refits the garment and looks up its pieces,
 * and the brows and lashes are reposed on the drawn skin before the figure shows. A
 * finish layer that cannot be mounted is left out, brows and lashes that cannot follow
 * stay as they last lay, and standard error names each with its reason. Without its
 * garments nobody is drawn. Disposal runs in reverse.
 * A required outfit keeps the whole subject hidden on any failed mount or placement.
 * The caller still disposes the instance on a failed mount.
 *
 * @throws Error when the garments cannot be mounted, and at a placement that they cannot follow.
 */
export function buildHumanDressedMatrix(
  figure: IHumanCaptureFigure,
  shots: readonly IHumanCaptureShot[],
  mounts: IHumanDressedMounts,
  { appearance, pigmentation }: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">,
  required: boolean = false,
  outfit?: (
    dressed: IHumanCaptureFigure,
    views: readonly IHumanCaptureShot[],
    attachments: ReadonlyMap<THREE.Mesh, THREE.Object3D | null>,
  ) => IHumanCaptureActionScene,
): IHumanCaptureActionScene {
  const { prepared, instance, root }: IHumanCaptureFigure = figure;
  root.visible = false;
  const readSource = prepareHumanDrawSource(mounts.textured?.sources);
  const settled: ReturnType<typeof settleHumanSkinFinish> = settleHumanSkinFinish(pigmentation, appearance?.skin);
  let clipped: number = mounts.textured?.clipped ?? 0;
  const layers: { dispose(): void }[] = [];
  const faults: Error[] = [];
  const report = required ? (error: Error): void => { faults.push(error); } : undefined;
  function checkFinish(at: string = ""): void {
    if (faults.length === 0) return;
    const errors: Error[] = faults.splice(0);
    throw new AggregateError(errors, at + errors.map(({ message }) => message).join("; "));
  }

  function release(): void {
    releaseHumanOutfit(layers.splice(0).reverse().map((layer) => () => layer.dispose()));
  }

  try {
    if (mounts.textured === undefined) {
      const skin: IHumanSkinPainter | undefined = mountHumanCaptureLayer(
        "the paint of skin and eyes",
        () => mounts.paint(instance, prepared),
        (layer) => {
          const paint: IHumanSkinPaint | undefined =
            prepareHumanSkinAppearance(prepared)(settled.pigmentation, settled.finish);
          layer.apply(paint);
          clipped = paint?.clipped ?? 0;
        },
        report,
      );
      if (skin !== undefined) layers.push(skin);
      for (const { path, reason } of settled.findings) console.error(`${path}: ${reason}`);
    }
    // Record the pieces added by the finish itself, including those that
    // follow a joint and therefore need no per-pose update of their own.
    const prior: Set<THREE.Object3D> = new Set();
    if (required) instance.model.object.traverse((piece) => { prior.add(piece); });
    const finish: IHumanCaptureFinish = mountHumanCaptureFinish(
      prepared,
      instance,
      appearance,
      mounts,
      readSource,
      report,
    );
    layers.push(finish);
    checkFinish(`${figure.person} at ${shots[0]?.action.name ?? "mount"}: `);
    const attachments: Map<THREE.Mesh, THREE.Object3D | null> = new Map();
    if (required) instance.model.object.traverse((piece) => {
      if (piece instanceof THREE.Mesh && !prior.has(piece)) attachments.set(piece, piece.parent);
    });
    // The garment mounts last, with the action scene.
    tellHumanSkinStage(
      figure.person,
      clipped === 0 ? "dress" : `dress: ${clipped} colours clipped`,
      { done: layers.length, total: layers.length + 1 },
    );
    const dressed: IHumanCaptureFigure = {
      ...figure,
      dispose(): void {
        releaseHumanOutfit([release, () => figure.dispose()]);
      },
    };
    function follow(): void {
      finish.update();
      checkFinish();
    }
    if (outfit) return outfit({ ...dressed, follow }, shots, attachments);
    return buildHumanUnderwearMatrix(
      dressed,
      shots,
      (skin, drawn, choice) => mounts.garment(skin, drawn, choice, readSource, undefined, required),
      appearance?.underwear ?? AutoMovieArchetypeUnderwear.SPORTS,
      {
        mannequin: false,
        required,
        attachments,
        follow,
      },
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
