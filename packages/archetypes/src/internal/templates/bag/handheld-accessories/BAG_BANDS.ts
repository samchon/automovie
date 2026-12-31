import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeBag } from "../../../../templates/props/AutoMovieArchetypeBag";
import { BAG_HANDBAG_SOURCE } from "./BAG_HANDBAG_SOURCE";
import { BAG_TOOLBOX_SOURCE } from "./BAG_TOOLBOX_SOURCE";

/** The cited band of each bag dimension, by kind, with its source. */
export const BAG_BANDS: typeof AutoMovieArchetypeBag.BANDS = {
  tote: {},
  backpack: {},
  suitcase: {},
  briefcase: {},
  toolbox: {
    width: AutoMovieArchetypeDraw.value("m", 0.482, BAG_TOOLBOX_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.25, BAG_TOOLBOX_SOURCE),
    depth: AutoMovieArchetypeDraw.value("m", 0.254, BAG_TOOLBOX_SOURCE),
  },
  handbag: {
    width: AutoMovieArchetypeDraw.value("m", 0.3, BAG_HANDBAG_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.28, BAG_HANDBAG_SOURCE),
    depth: AutoMovieArchetypeDraw.value("m", 0.2, BAG_HANDBAG_SOURCE),
  },
  duffel: {},
};
