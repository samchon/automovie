import type { AutoMovieArchetypeEarbuds } from "../../../../templates/props/AutoMovieArchetypeEarbuds";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareEarbudPart } from "./declareEarbudPart";
import { EARBUDS_REFERENCE } from "./EARBUDS_REFERENCE";
import { EARBUDS_BUILDS } from "../earbuds/EARBUDS_BUILDS";
import { declareEarbudCasePart } from "./declareEarbudCasePart";

export function selectEarbudsPart(params: AutoMovieArchetypeEarbuds.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "earbud"
    ? declareEarbudPart(params, EARBUDS_REFERENCE.earbud, {
        ...EARBUDS_BUILDS.earbud,
        ...params.build,
      })
    : declareEarbudCasePart(params, EARBUDS_REFERENCE.chargingCase, {
        ...EARBUDS_BUILDS.chargingCase,
        ...params.build,
      });
}
