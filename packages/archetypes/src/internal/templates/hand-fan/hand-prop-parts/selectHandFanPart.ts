import type { AutoMovieArchetypeHandFan } from "../../../../templates/props/AutoMovieArchetypeHandFan";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declarePaddleFanPart } from "./declarePaddleFanPart";
import { HAND_FAN_REFERENCE } from "./HAND_FAN_REFERENCE";
import { declareFoldingFanPart } from "./declareFoldingFanPart";

export function selectHandFanPart(params: AutoMovieArchetypeHandFan.IPartParams = {}): IAutoMoviePartAssembly {
  return params.kind === "paddle"
    ? declarePaddleFanPart(params, HAND_FAN_REFERENCE.paddle)
    : declareFoldingFanPart(params, HAND_FAN_REFERENCE.folding);
}
