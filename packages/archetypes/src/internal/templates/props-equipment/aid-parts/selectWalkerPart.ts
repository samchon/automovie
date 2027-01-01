import type { AutoMovieArchetypeWalker } from "../../../../templates/props/AutoMovieArchetypeWalker";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareRollatorPart } from "./declareRollatorPart";
import { WALKER_ROLLATOR_REFERENCE } from "./WALKER_ROLLATOR_REFERENCE";
import { declareWalkingFramePart } from "./declareWalkingFramePart";
import { WALKER_REFERENCE } from "./WALKER_REFERENCE";

export function selectWalkerPart(params: AutoMovieArchetypeWalker.IFramePartParams | AutoMovieArchetypeWalker.IRollatorPartParams = {}): IAutoMoviePartAssembly {
  return params.variant === "rollator"
    ? declareRollatorPart(params, WALKER_ROLLATOR_REFERENCE)
    : declareWalkingFramePart(params, WALKER_REFERENCE.standard);
}
