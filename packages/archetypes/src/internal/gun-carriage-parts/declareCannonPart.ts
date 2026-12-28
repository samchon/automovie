import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { fieldGunPart } from "./fieldGunPart";
import { mortarPart } from "./mortarPart";
import { navalGunPart } from "./navalGunPart";
import { swivelGunPart } from "./swivelGunPart";

/** A cannon of any kind on what carries it. */
export function declareCannonPart(
  params: AutoMovieArchetypeCannon.IPartParams,
  reference: typeof AutoMovieArchetypeCannon.REFERENCE,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "navalGun":
      return navalGunPart(params, reference.navalGun);
    case "mortar":
      return mortarPart(params);
    case "swivelGun":
      return swivelGunPart(params, reference.swivelGun);
    case "fieldGun":
    case undefined:
      return fieldGunPart(params, reference.fieldGun.recoil);
  }
}
