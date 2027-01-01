import type { AutoMovieArchetypeCoin } from "../../../../templates/props/AutoMovieArchetypeCoin";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareCoinPart } from "./declareCoinPart";
import { COIN_REFERENCE } from "./COIN_REFERENCE";
import { COIN_STANDARDS } from "./COIN_STANDARDS";
import { COIN_BUILD } from "../coin/COIN_BUILD";

export function selectCoinPart(params: AutoMovieArchetypeCoin.IPartParams = {}): IAutoMoviePartAssembly {
  return declareCoinPart(
    params,
    params.model === undefined ? COIN_REFERENCE : COIN_STANDARDS[params.model],
    { ...COIN_BUILD, ...params.build },
  );
}
