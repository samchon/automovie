import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";

import type { IHumanLashDiagnostic } from "../../internal/eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanCaptureFinish } from "./IHumanCaptureFinish";
import type { IHumanLashMount } from "./eyelashes/IHumanLashMount";
import type { IHumanAppearanceChoice } from "./hair/IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./hair/IHumanAppearanceMount";
import type { prepareHumanDrawSource } from "./prepareHumanDrawSource";
import type { IHumanDressedMounts } from "./underwear/IHumanDressedMounts";

/**
 * Mount one person's scalp hair, brows and lashes on a rendered instance.
 *
 * The brows and lashes stay hidden until the first `update`. Lashes with faults
 * are drawn as far as they grow, and standard error names each fault. A layer that
 * fails to follow a placement stays as it last lay, and standard error names the
 * reason. One that fails to mount releases the layers before it. The caller still
 * disposes the instance.
 *
 * @param prepared Immutable prepared skin of the instance.
 * @param instance Live instance at its prepared rest shape.
 * @param choice Hair, brows and lashes to draw. An absent one draws nothing.
 * @param mounts Makers of the two layers.
 * @param readSource Prepared vertex behind each drawn body vertex.
 * @throws {Error} For a refused look, or an instance that no longer draws the prepared skin.
 */
export function mountHumanCaptureFinish(
  prepared: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: (IHumanAppearanceChoice & Partial<Pick<IAutoMovieHumanAppearance, "lashPair">>) | undefined,
  mounts: Pick<IHumanDressedMounts, "appearance" | "lashes">,
  readSource: ReturnType<typeof prepareHumanDrawSource>,
): IHumanCaptureFinish {
  const layers: { dispose(): void }[] = [];

  function dispose(): void {
    const failures: unknown[] = [];
    while (layers.length !== 0)
      try {
        layers.pop()!.dispose();
      } catch (error) {
        failures.push(error);
      }
    if (failures.length !== 0)
      throw new AggregateError(failures, "Hair and lash disposal failed.");
  }

  try {
    const hair: IHumanAppearanceMount = mounts.appearance(prepared, instance, readSource);
    layers.push(hair);
    hair.apply(choice);
    const lashes: IHumanLashMount = mounts.lashes(prepared, instance, readSource);
    layers.push(lashes);
    const outcome: IHumanLashOutcome = lashes.apply(choice?.lashPair, "card", choice?.skin?.seed);
    if (!outcome.success)
      console.error(`The lashes are drawn with faults: ${outcome.diagnostics.map(
        (diagnostic: IHumanLashDiagnostic): string => `${diagnostic.path}: ${diagnostic.reason}`,
      ).join("; ")}.`);
    return {
      profile: { ...hair.profile, lashes: lashes.profile },
      update(): void {
        for (const [name, layer] of [["brows", hair], ["lashes", lashes]] as const)
          try {
            layer.update();
          } catch (error) {
            console.error(`The ${name} are drawn as they last lay:`, error);
          }
      },
      dispose,
    };
  } catch (error) {
    try {
      dispose();
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], "Hair and lashes released incompletely.");
    }
    throw error;
  }
}
