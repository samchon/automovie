import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

export interface IHumanArmPartOwner {
  part: number;
  owner: HumanArmSegment;
}
