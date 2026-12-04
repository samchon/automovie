import type { HumanArmSegment } from "../../../posture/internal/HumanArmSegment";

export interface IHumanArmPartOwner {
  part: number;
  owner: HumanArmSegment;
}
