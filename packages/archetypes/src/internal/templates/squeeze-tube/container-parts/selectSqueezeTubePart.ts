import type { AutoMovieArchetypeSqueezeTube } from "../../../../templates/props/AutoMovieArchetypeSqueezeTube";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSqueezeTubePart } from "./declareSqueezeTubePart";
import { SQUEEZE_TUBE_REFERENCE } from "./SQUEEZE_TUBE_REFERENCE";
import { SQUEEZE_TUBE_MODELS } from "./SQUEEZE_TUBE_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "../handheld-accessories/GROOMING_PROP_DRAW_TUBE_LENGTHS";

export function selectSqueezeTubePart(params: AutoMovieArchetypeSqueezeTube.IPartParams = {}): IAutoMoviePartAssembly {
  return declareSqueezeTubePart(params, {
    REFERENCE: SQUEEZE_TUBE_REFERENCE,
    MODELS: SQUEEZE_TUBE_MODELS,
    LENGTHS: GROOMING_PROP_DRAW_TUBE_LENGTHS,
  });
}
