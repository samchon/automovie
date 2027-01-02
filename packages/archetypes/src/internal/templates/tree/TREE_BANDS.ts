import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { TREE_SILVICS } from "./TREE_SILVICS";
import { TREE_CROWN } from "./TREE_CROWN";
import { TREE_MOISTURE } from "./TREE_MOISTURE";
import { TREE_WIND_RIVER } from "./TREE_WIND_RIVER";
import { TREE_LIVE_CROWN } from "./TREE_LIVE_CROWN";
import { TREE_FIR_MOISTURE } from "./TREE_FIR_MOISTURE";

export const TREE_BANDS: Readonly<Record<AutoMovieArchetypeTree.Kind, Readonly<Record<AutoMovieArchetypeTree.TreeDimension, IAutoMovieModelBand>>>> = {
  whiteOak: {
    height: { minimum: 24, maximum: 30, unit: "m", source: TREE_SILVICS },
    dbh: { minimum: 0.91, maximum: 1.22, unit: "m", source: TREE_SILVICS },
    crownBase: { minimum: 1 - 0.749, maximum: 1 - 0.25, unit: "", source: TREE_CROWN },
    moisture: { minimum: 0.64, maximum: 0.78, unit: "", source: TREE_MOISTURE },
  },
  douglasFir: {
    height: { minimum: 50.8, maximum: 61.6, unit: "m", source: TREE_WIND_RIVER },
    dbh: { minimum: 0.871, maximum: 1.535, unit: "m", source: TREE_WIND_RIVER },
    crownBase: { minimum: 1 - 0.64, maximum: 1 - 0.45, unit: "", source: TREE_LIVE_CROWN },
    moisture: { minimum: 0.37, maximum: 1.15, unit: "", source: TREE_FIR_MOISTURE },
  },
};
