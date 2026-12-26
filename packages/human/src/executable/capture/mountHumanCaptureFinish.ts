import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";

import type { IHumanLashDiagnostic } from "../../internal/eyelashes/IHumanLashDiagnostic";
import type { IHumanLashOutcome } from "../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanAppearanceFinding } from "../../internal/appearance-model/IHumanAppearanceFinding";
import type { IHumanCaptureFinish } from "./IHumanCaptureFinish";
import type { IHumanLashMount } from "./eyelashes/IHumanLashMount";
import type { IHumanAppearanceChoice } from "./hair/IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./hair/IHumanAppearanceMount";
import { mountHumanCaptureLayer } from "./mountHumanCaptureLayer";
import type { prepareHumanDrawSource } from "./prepareHumanDrawSource";
import type { IHumanDressedMounts } from "./underwear/IHumanDressedMounts";

/**
 * Mount one person's scalp hair, brows and lashes on a rendered instance.
 *
 * The brows and lashes stay hidden until the first `update`. In diagnostic captures, lashes with faults
 * are drawn as far as they grow, and standard error names each fault. A layer that
 * fails to follow a placement stays as it last lay, and standard error names the
 * reason. One that cannot be mounted is left out in the same way, and so is the scalp
 * hair or the pair of brows alone where the other can grow. The caller still disposes
 * the instance.
 *
 * @param prepared Immutable prepared skin of the instance.
 * @param instance Live instance at its prepared rest shape.
 * @param choice Hair, brows and lashes to draw. An absent one draws nothing.
 * @param mounts Makers of the two layers.
 * @param readSource Prepared vertex behind each drawn body vertex.
 * @param report Receives mount and placement failures when a complete finish is required.
 */
export function mountHumanCaptureFinish(
  prepared: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: (IHumanAppearanceChoice & Partial<Pick<IAutoMovieHumanAppearance, "lashPair">>) | undefined,
  mounts: Pick<IHumanDressedMounts, "appearance" | "lashes">,
  readSource: ReturnType<typeof prepareHumanDrawSource>,
  report?: (failure: Error) => void,
): IHumanCaptureFinish {
  const hair: IHumanAppearanceMount | undefined = mountHumanCaptureLayer(
    "scalp hair and brows",
    () => mounts.appearance(prepared, instance, readSource),
    (layer) => growHair(layer, choice, report),
    report,
  );
  const lashes: IHumanLashMount | undefined = mountHumanCaptureLayer(
    "lashes",
    () => mounts.lashes(prepared, instance, readSource),
    (layer) => {
      const outcome: IHumanLashOutcome = layer.apply(choice?.lashPair, "card", choice?.skin?.seed);
      if (!outcome.success) {
        const details: string = outcome.diagnostics.map(
          (diagnostic: IHumanLashDiagnostic): string => `${diagnostic.path}: ${diagnostic.reason}`,
        ).join("; ");
        if (report) report(new Error(`Incomplete lashes: ${details}.`, { cause: outcome }));
        else console.error(`The lashes are drawn with faults: ${details}.`);
      }
    },
    report,
  );
  const layers: { dispose(): void }[] = [hair, lashes].filter((layer) => layer !== undefined);
  return {
    update(): void {
      for (const [name, layer] of [["brows", hair], ["lashes", lashes]] as const)
        try {
          layer?.update();
        } catch (error) {
          if (report) report(new Error(`Stale ${name}: ${String(error)}`, { cause: error }));
          else console.error(`The ${name} are drawn as they last lay:`, error);
        }
    },
    dispose(): void {
      const failures: unknown[] = [];
      while (layers.length !== 0)
        try {
          layers.pop()!.dispose();
        } catch (error) {
          failures.push(error);
        }
      if (failures.length !== 0)
        throw new AggregateError(failures, "Hair and lash disposal failed.");
    },
  };
}

/** Draw the hair and the brows, or the one of them that can grow. */
function growHair(
  layer: IHumanAppearanceMount,
  choice: IHumanAppearanceChoice | undefined,
  report?: (failure: Error) => void,
): void {
  try {
    layer.apply(choice);
  } catch (error) {
    if (choice?.hair === undefined || choice.browPair === undefined) throw error;
    const { hair, browPair, ...rest }: IHumanAppearanceChoice = choice;
    const other: string | undefined = ([["scalp hair", { ...rest, browPair }], ["brows", { ...rest, hair }]] as const)
      .find(([, kept]): boolean => {
        try {
          layer.apply(kept);
          return true;
        } catch {
          return false;
        }
      })?.[0];
    if (other === undefined) throw error;
    if (report) report(new Error(`Missing ${other}: ${String(error)}`, { cause: error }));
    else console.error(`The person is drawn without ${other}:`, error);
  }
  if (layer.findings.length !== 0)
    console.error(`The scalp hair and brows depart from what was asked: ${layer.findings.map(
      ({ path, reason }: IHumanAppearanceFinding): string => `${path}: ${reason}`,
    ).join("; ")}`);
}
