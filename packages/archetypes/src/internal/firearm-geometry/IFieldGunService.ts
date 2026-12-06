import type { IFieldGunServiceRecoil } from "./IFieldGunServiceRecoil";
import type { IFieldGunServiceToggle } from "./IFieldGunServiceToggle";

/** The field gun's service, `FIELD_GUN_SERVICE`. */
export interface IFieldGunService {
  shot: number;
  shotMass: number;
  velocity: number;
  recoil: Readonly<IFieldGunServiceRecoil>;
  lanyard: number;
  line: number;
  toggle: Readonly<IFieldGunServiceToggle>;
  tube: number;
  wire: number;
  handspike: number;
}
