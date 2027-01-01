import type { AutoMovieArchetypeWashbasin } from "../../../templates/architecture/AutoMovieArchetypeWashbasin";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { WASHBASIN_KINGSTON_SOURCE } from "./WASHBASIN_KINGSTON_SOURCE";
import { WASHBASIN_TAP_SOURCE } from "./WASHBASIN_TAP_SOURCE";

export const WASHBASIN_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeWashbasin.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
> = {
  width: AutoMovieArchetypeDraw.value("m", 0.54, WASHBASIN_KINGSTON_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", 0.46, WASHBASIN_KINGSTON_SOURCE),
  bowlWidth: AutoMovieArchetypeDraw.value("m", 0.406, WASHBASIN_KINGSTON_SOURCE),
  bowlDepth: AutoMovieArchetypeDraw.value("m", 0.254, WASHBASIN_KINGSTON_SOURCE),
  basinDepth: AutoMovieArchetypeDraw.value("m", 0.257, WASHBASIN_KINGSTON_SOURCE),
  tapHeight: AutoMovieArchetypeDraw.band("m", 0.146, 0.169, WASHBASIN_TAP_SOURCE),
  tapReach: AutoMovieArchetypeDraw.band("m", 0.106, 0.109, WASHBASIN_TAP_SOURCE),
  tapOutlet: AutoMovieArchetypeDraw.band("m", 0.056, 0.095, WASHBASIN_TAP_SOURCE),
};
