import type { IHumanArmPartContact } from "../clearance/IHumanArmPartContact";

import type { IFixedBodyPart } from "./IFixedBodyPart";

export interface IBodyContactAt {
  fixed: IFixedBodyPart;
  moving: readonly number[];
  pair: IHumanArmPartContact;
  bucket: number;
  allowance: number;
}
