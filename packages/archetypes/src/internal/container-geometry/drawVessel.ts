import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_BANDS } from "./VESSEL_BANDS";
import { VESSEL_MODELS } from "./VESSEL_MODELS";
import { VESSEL_UNITS } from "./VESSEL_UNITS";

/**
 * The dimensions of the vessel family. A bowl or an ashtray is one of the read
 * models whole.
 */
export function drawVessel(
  kind: AutoMovieArchetypeVessel.Kind,
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeVessel.Dimension,
  { kind: AutoMovieArchetypeVessel.Kind; model?: AutoMovieArchetypeVessel.Model }
> {
  const dish = (
    of: "bowl" | "ashtray",
  ): IAutoMovieModelOption<AutoMovieArchetypeVessel.Dimension> => ({
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(VESSEL_MODELS[of] ?? {}).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "vessel",
    units: VESSEL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          bowl: dish("bowl"),
          ashtray: dish("ashtray"),
          saucepan: { bands: VESSEL_BANDS.saucepan },
          stockpot: { bands: VESSEL_BANDS.stockpot },
          vase: { bands: VESSEL_BANDS.vase },
        },
      },
    },
  };
}
