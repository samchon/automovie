import { prepareFixedArmCollisionSolid } from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { prepareHumanLinkCertificateCertify } from "../../limb-chain-placement/prepareHumanLinkCertificateCertify";

/**
 * What a waypoint fixes of one cluster's part: its audit offset, whether it is
 * left unread against each of the arm's shapes, and its own shapes.
 */
export interface IClusterPart {
  part: number;
  offset: number;
  bounds: HumanArmTrajectoryBox;
  certify: ReturnType<typeof prepareHumanLinkCertificateCertify>;
  related: readonly boolean[];
  shapes: readonly ReturnType<typeof prepareFixedArmCollisionSolid>[];
}
