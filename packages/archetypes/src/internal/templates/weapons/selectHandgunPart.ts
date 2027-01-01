import type { AutoMovieArchetypeHandgun } from "../../../templates/weapons/AutoMovieArchetypeHandgun";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareHandgunPart } from "./declareHandgunPart";
import { HANDGUN_AMMUNITION } from "./HANDGUN_AMMUNITION";
import { HANDGUN_BUILD } from "./HANDGUN_BUILD";

export function selectHandgunPart(params?: AutoMovieArchetypeHandgun.IPartParams): IAutoMoviePartAssembly {
  return declareHandgunPart({
    ...params,
    ...(params?.loaded ? { load: params.load ?? HANDGUN_AMMUNITION[params.frame ?? "fullSize"] } : {}),
    build: { ...HANDGUN_BUILD, ...params?.build },
  });
}
