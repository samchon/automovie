import type * as THREE from "three";

import type { IHumanLashDiagnostic } from "../../../internal/eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { prepareHumanSkinAppearance } from "../../../internal/skin-appearance/prepareHumanSkinAppearance";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanLashMount } from "../eyelashes/IHumanLashMount";
import { HUMAN_APPEARANCE_LOOKS } from "../hair/HUMAN_APPEARANCE_LOOKS";
import type { IHumanAppearanceLook } from "../hair/IHumanAppearanceLook";
import type { IHumanAppearanceMount } from "../hair/IHumanAppearanceMount";
import type { IHumanSkinPainter } from "../skin-appearance/IHumanSkinPainter";
import type { IHumanVisemeScene } from "../viseme/IHumanVisemeScene";
import { HUMAN_DRESSED_LASH_PAIR } from "./HUMAN_DRESSED_LASH_PAIR";
import { HUMAN_DRESSED_PIGMENTATION } from "./HUMAN_DRESSED_PIGMENTATION";
import type { IHumanDressedMounts } from "./IHumanDressedMounts";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";

/**
 * Draw the report's frames on pigmented skin with the brown crop, its brows,
 * the lash inspection's standard lashes and the underwear inspection's opaque
 * sports set.
 *
 * Each layer reads what the previous one wrote, so they mount in this order
 * on the private single-instance template: skin pigment and irises, hair and
 * brow paint over the painted skin, lashes, then the garment. After every
 * placement the garment inspection refits the garment, the lashes are reposed
 * on the drawn lids, and the garment is verified before the figure shows; a
 * failed update leaves it hidden. Disposal runs in reverse. A failure while
 * dressing releases the layers already mounted and leaves the figure hidden.
 * The caller still disposes the instance.
 */
export function buildHumanDressedMatrix(
  input: Omit<IHumanVisemeScene, "mouth">,
  centre: THREE.Vector3,
  size: number,
  mounts: IHumanDressedMounts,
): IHumanCaptureActionScene {
  const { prepared, instance, root }: typeof input = input;
  root.visible = false;
  const look: IHumanAppearanceLook | undefined = HUMAN_APPEARANCE_LOOKS.find(
    (entry: IHumanAppearanceLook): boolean => entry.name === "brown crop",
  );
  if (look === undefined) throw new Error("Missing the dressed hair look.");
  const start: number = performance.now();
  const paint: IHumanSkinPaint | undefined =
    prepareHumanSkinAppearance(prepared)(HUMAN_DRESSED_PIGMENTATION);
  const layers: { dispose(): void }[] = [];

  function release(): void {
    const failures: unknown[] = [];
    while (layers.length !== 0)
      try { layers.pop()!.dispose(); }
      catch (error) { failures.push(error); }
    if (failures.length !== 0)
      throw new AggregateError(failures, "Dressed layer disposal failed.");
  }

  try {
    const skin: IHumanSkinPainter = mounts.paint(instance, prepared);
    layers.push(skin);
    skin.apply(paint);
    const appearance: IHumanAppearanceMount = mounts.appearance(prepared, instance);
    layers.push(appearance);
    // The hair matrix draws its standard crop as cards.
    appearance.apply(look.choice, "cards");
    const lashes: IHumanLashMount = mounts.lashes(prepared, instance);
    layers.push(lashes);
    // The lash matrix draws its standard pair as tubes. Success draws both
    // sides, since both have a positive length.
    const outcome: IHumanLashOutcome = lashes.apply(HUMAN_DRESSED_LASH_PAIR, "tube");
    // A capture record keeps only the message, so it names every fault.
    if (!outcome.success)
      throw new Error(`The dressed lashes were refused: ${outcome.diagnostics.map(
        (diagnostic: IHumanLashDiagnostic): string => `${diagnostic.path}: ${diagnostic.reason}`,
      ).join("; ")}.`, { cause: outcome.diagnostics });
    console.info("human.skin.stage " + JSON.stringify({
      phase: "dress",
      milliseconds: performance.now() - start,
      clipped: paint?.clipped ?? 0,
      ...appearance.profile,
      lashes: lashes.profile,
    }));
    const garment = (
      ...args: Parameters<IHumanDressedMounts["garment"]>
    ): { update(): void; dispose(): void } => {
      const fitted: ReturnType<IHumanDressedMounts["garment"]> = mounts.garment(...args);
      return {
        update(): void {
          fitted.update();
          lashes.update();
        },
        dispose(): void {
          fitted.dispose();
        },
      };
    };
    return buildHumanUnderwearMatrix(
      {
        ...input,
        dispose(): void {
          try {
            release();
          } finally {
            input.dispose();
          }
        },
      },
      centre,
      size,
      garment,
      "dressed",
    );
  } catch (error) {
    try {
      release();
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], "Dressing failed and released incompletely.");
    }
    throw error;
  }
}
