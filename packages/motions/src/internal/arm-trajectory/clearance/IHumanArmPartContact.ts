import type { IHumanArmPartOwner as IArmPart } from "./IHumanArmPartOwner";
import { prepareHumanPartContacts } from "../../../posture/internal/prepareHumanPartContacts";

export interface IHumanArmPartContact extends IArmPart {
  fixedFirst: boolean;
  reference: number;
  read: ReturnType<ReturnType<typeof prepareHumanPartContacts>>["read"];
}
