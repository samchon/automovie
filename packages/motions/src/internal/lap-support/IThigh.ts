import { prepareHumanMaterialContactPair } from "../material-contact/geometry/prepareHumanMaterialContactPair";
import { prepareStrikingRegion } from "../striking-body/prepareStrikingRegion";

/**
 * A receiving thigh and its pairing with the sitter's pelvis.
 */
export interface IThigh {
  surface: ReturnType<typeof prepareStrikingRegion>;
  pair: ReturnType<typeof prepareHumanMaterialContactPair>;
}
