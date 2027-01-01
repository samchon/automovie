import type { AutoMovieArchetypeProductionGear } from "../../../../templates/props/AutoMovieArchetypeProductionGear";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { PRODUCTION_BUILD } from "../production-gear/PRODUCTION_BUILD";
import { declareClapperboardPart } from "./declareClapperboardPart";
import { PRODUCTION_GEAR_REFERENCE } from "./PRODUCTION_GEAR_REFERENCE";
import { declareBoomPolePart } from "./declareBoomPolePart";
import { declareCameraRigPart } from "./declareCameraRigPart";

export function selectProductionGearPart(params: AutoMovieArchetypeProductionGear.IPartParams): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeProductionGear.IBuild = { ...PRODUCTION_BUILD, ...params.build };
  switch (params.kind) {
    case "clapperboard":
      return declareClapperboardPart(params, PRODUCTION_GEAR_REFERENCE.clapperboard, build);
    case "boomPole":
      return declareBoomPolePart(params, PRODUCTION_GEAR_REFERENCE.boomPole, build);
    case "tripodCameraRig":
      return declareCameraRigPart(params, PRODUCTION_GEAR_REFERENCE.tripodCameraRig, build);
  }
}
