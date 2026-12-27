import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { declareBoxCutterPart } from "./declareBoxCutterPart";
import { declareTapeDispenserPart } from "./declareTapeDispenserPart";

/** The packing tool of the asked kind. */
export function declarePackingToolPart(
  params: AutoMovieArchetypePackingTools.IPartParams,
  reference: typeof AutoMovieArchetypePackingTools.REFERENCE,
  builds: {
    readonly cutter: AutoMovieArchetypePackingTools.IBoxCutterBuild;
    readonly dispenser: AutoMovieArchetypePackingTools.ITapeDispenserBuild;
  },
): IAutoMoviePartAssembly {
  return params.kind === "packingTapeDispenser"
    ? declareTapeDispenserPart(params, reference.packingTapeDispenser, builds.dispenser)
    : declareBoxCutterPart(params, reference.boxCutter, builds.cutter);
}
