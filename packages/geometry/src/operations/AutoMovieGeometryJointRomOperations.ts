import { ANGLE_PAST_RANGE as internalANGLE_PAST_RANGE } from "../internal/joint-rom/ANGLE_PAST_RANGE";
import type { IRomScan as internalIRomScan } from "../internal/joint-rom/IRomScan";
import { prepareJointRomOvershoot as internalPrepareJointRomOvershoot } from "../internal/joint-rom/prepareJointRomOvershoot";
import { prepareScanBoneRom as internalPrepareScanBoneRom } from "../internal/joint-rom/prepareScanBoneRom";
import { prepareScanJointRom as internalPrepareScanJointRom } from "../internal/joint-rom/prepareScanJointRom";
import { prepareToRigAngle as internalPrepareToRigAngle } from "../internal/joint-rom/prepareToRigAngle";
import { swingConeAngle as internalSwingConeAngle } from "../internal/joint-rom/swingConeAngle";
import { tellFreeJoints as internalTellFreeJoints } from "../internal/joint-rom/tellFreeJoints";

/** Shared joint rom operations. */
export namespace AutoMovieGeometryJointRomOperations {
  export const ANGLE_PAST_RANGE = internalANGLE_PAST_RANGE;
  export type IRomScan = internalIRomScan;
  export const prepareJointRomOvershoot = internalPrepareJointRomOvershoot;
  export const prepareScanBoneRom = internalPrepareScanBoneRom;
  export const prepareScanJointRom = internalPrepareScanJointRom;
  export const prepareToRigAngle = internalPrepareToRigAngle;
  export const swingConeAngle = internalSwingConeAngle;
  export const tellFreeJoints = internalTellFreeJoints;
}
