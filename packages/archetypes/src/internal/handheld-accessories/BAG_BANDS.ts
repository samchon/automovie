import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { BAG_LOADS } from "../container-geometry/BAG_LOADS";
import { BAG_HANDBAG_SOURCE } from "./BAG_HANDBAG_SOURCE";
import { BAG_TOOLBOX_SOURCE } from "./BAG_TOOLBOX_SOURCE";

/** The cited band of each bag dimension, by kind, with its source. */
export const BAG_BANDS: typeof AutoMovieArchetypeBag.BANDS = {
  tote: {
    load: BAG_LOADS.carried,
  },
  backpack: {
    load: BAG_LOADS.carried,
  },
  suitcase: {
    load: BAG_LOADS.suitcase,
  },
  briefcase: {
    load: BAG_LOADS.carried,
  },
  toolbox: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(0.482, 0.482, BAG_TOOLBOX_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.25, 0.25, BAG_TOOLBOX_SOURCE),
    depth: AutoMovieArchetypeBand.metres(0.254, 0.254, BAG_TOOLBOX_SOURCE),
  },
  handbag: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(0.3, 0.3, BAG_HANDBAG_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.28, 0.28, BAG_HANDBAG_SOURCE),
    depth: AutoMovieArchetypeBand.metres(0.2, 0.2, BAG_HANDBAG_SOURCE),
  },
  duffel: {
    load: BAG_LOADS.carried,
  },
};
