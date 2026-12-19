import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { TRAY_BANDS } from "./TRAY_BANDS";
import { TRAY_MODELS } from "./TRAY_MODELS";
import { TRAY_UNITS } from "./TRAY_UNITS";

/** The dimensions of a tray or a basket, one of the read models whole. */
export function drawTray(
  kind: AutoMovieArchetypeTray.Kind,
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeTray.Dimension,
  { kind: AutoMovieArchetypeTray.Kind; model?: AutoMovieArchetypeTray.Model }
> {
  const option = (
    of: AutoMovieArchetypeTray.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeTray.Dimension> => ({
    bands: TRAY_BANDS[of],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(TRAY_MODELS[of]).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "tray",
    units: TRAY_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: { tray: option("tray"), basket: option("basket") },
      },
    },
  };
}
