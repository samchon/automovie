import { FIELD_GUN_CARRIAGE } from "./FIELD_GUN_CARRIAGE";
import { FIELD_GUN_ESTIMATES } from "./FIELD_GUN_ESTIMATES";
import { FIELD_GUN_SCREW } from "./FIELD_GUN_SCREW";
import { FIELD_GUN_SERVICE } from "./FIELD_GUN_SERVICE";
import { FIELD_GUN_SOURCE } from "./FIELD_GUN_SOURCE";
import { FIELD_GUN_TUBE } from "./FIELD_GUN_TUBE";
import { FIELD_GUN_VENT } from "./FIELD_GUN_VENT";
import type { IFieldGunScrew } from "./IFieldGunScrew";
import type { IFieldGunService } from "./IFieldGunService";
import type { IFieldGunServiceRecoil } from "./IFieldGunServiceRecoil";
import type { IFieldGunServiceToggle } from "./IFieldGunServiceToggle";

/**
 * The 6-pdr field gun's tables under their former names, kept only until the
 * stage-mechanisms readers move to the `FIELD_GUN_*` constants; each member is
 * the constant it names.
 */
export namespace FIELD_GUN {
  /** `FIELD_GUN_SOURCE`. */
  export const SOURCE: string = FIELD_GUN_SOURCE;

  /** `FIELD_GUN_TUBE`. */
  export const TUBE: typeof FIELD_GUN_TUBE = FIELD_GUN_TUBE;

  /** `FIELD_GUN_CARRIAGE`. */
  export const CARRIAGE: typeof FIELD_GUN_CARRIAGE = FIELD_GUN_CARRIAGE;

  /** `FIELD_GUN_VENT`. */
  export const VENT: number = FIELD_GUN_VENT;

  /** `FIELD_GUN_SCREW`. */
  export const SCREW: Readonly<IScrew> = FIELD_GUN_SCREW;

  /** `FIELD_GUN_SERVICE`. */
  export const SERVICE: Readonly<IService> = FIELD_GUN_SERVICE;

  /** `FIELD_GUN_ESTIMATES`. */
  export const ESTIMATES: typeof FIELD_GUN_ESTIMATES = FIELD_GUN_ESTIMATES;

  /** `IFieldGunScrew`. */
  export type IScrew = IFieldGunScrew;

  /** `IFieldGunServiceRecoil`. */
  export type IServiceRecoil = IFieldGunServiceRecoil;

  /** `IFieldGunServiceToggle`. */
  export type IServiceToggle = IFieldGunServiceToggle;

  /** `IFieldGunService`. */
  export type IService = IFieldGunService;
}
