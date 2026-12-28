import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { declareChiselPart } from "./declareChiselPart";
import { declareMeasuringTapePart } from "./declareMeasuringTapePart";
import { declareSandingBlockPart } from "./declareSandingBlockPart";

/** The woodworking tool of the asked kind. */
export function declareWoodworkingToolPart(
  params: AutoMovieArchetypeWoodworkingTool.IPartParams,
  reference: typeof AutoMovieArchetypeWoodworkingTool.REFERENCE,
  builds: AutoMovieArchetypeWoodworkingTool.IBuilds,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case undefined:
    case "chisel":
      return declareChiselPart(params, reference.chisel, builds.chisel);
    case "sandingBlock":
      return declareSandingBlockPart(params, reference.sandingBlock);
    case "measuringTape":
      return declareMeasuringTapePart(params, reference.measuringTape, builds.measuringTape);
  }
}
