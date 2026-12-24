import { ANGLE_PAST_RANGE as internalANGLE_PAST_RANGE } from "../internal/joint-rom/ANGLE_PAST_RANGE";
import { readJointRomConstraint as internalReadJointRomConstraint } from "../internal/joint-rom/readJointRomConstraint";
import { clinicalToRig as internalClinicalToRig } from "../internal/joint-rom/clinicalToRig";
import { gatedRange as internalGatedRange } from "../internal/joint-rom/gatedRange";
import type { IRomGate as internalIRomGate } from "../internal/joint-rom/IRomGate";
import type { IRomReport as internalIRomReport } from "../internal/joint-rom/IRomReport";
import type { IRomScan as internalIRomScan } from "../internal/joint-rom/IRomScan";
import { prepareFlexedCeiling as internalPrepareFlexedCeiling } from "../internal/joint-rom/prepareFlexedCeiling";
import { prepareFlexedRange as internalPrepareFlexedRange } from "../internal/joint-rom/prepareFlexedRange";
import { prepareGate as internalPrepareGate } from "../internal/joint-rom/prepareGate";
import { prepareJointRomOvershoot as internalPrepareJointRomOvershoot } from "../internal/joint-rom/prepareJointRomOvershoot";
import { prepareJointRomScan as internalPrepareJointRomScan } from "../internal/joint-rom/prepareJointRomScan";
import type { IJointSumFault as internalIJointSumFault } from "../internal/joint-rom/IJointSumFault";
import { prepareJointSumLimits as internalPrepareJointSumLimits } from "../internal/joint-rom/prepareJointSumLimits";
import { prepareScanBoneRom as internalPrepareScanBoneRom } from "../internal/joint-rom/prepareScanBoneRom";
import { prepareScanJointRom as internalPrepareScanJointRom } from "../internal/joint-rom/prepareScanJointRom";
import { prepareSphericalBoxMiss as internalPrepareSphericalBoxMiss } from "../internal/joint-rom/prepareSphericalBoxMiss";
import { prepareToClinicalAngle as internalPrepareToClinicalAngle } from "../internal/joint-rom/prepareToClinicalAngle";
import { prepareToRigAngle as internalPrepareToRigAngle } from "../internal/joint-rom/prepareToRigAngle";
import { ROM_TOLERANCE as internalROM_TOLERANCE } from "../internal/joint-rom/ROM_TOLERANCE";
import { SWING_TWIST_EDGE as internalSWING_TWIST_EDGE } from "../internal/joint-rom/SWING_TWIST_EDGE";
import { swingConeAngle as internalSwingConeAngle } from "../internal/joint-rom/swingConeAngle";

/** Shared joint rom operations. */
export namespace AutoMovieGeometryJointRomOperations {
  export const ANGLE_PAST_RANGE = internalANGLE_PAST_RANGE;
  export const clinicalToRig = internalClinicalToRig;
  export const gatedRange = internalGatedRange;
  export type IRomGate = internalIRomGate;
  export type IRomReport = internalIRomReport;
  export type IRomScan = internalIRomScan;
  export const prepareFlexedCeiling = internalPrepareFlexedCeiling;
  export const prepareFlexedRange = internalPrepareFlexedRange;
  export const prepareGate = internalPrepareGate;
  export const prepareJointRomOvershoot = internalPrepareJointRomOvershoot;
  export const prepareJointRomScan = internalPrepareJointRomScan;
  export type IJointSumFault = internalIJointSumFault;
  export const prepareJointSumLimits = internalPrepareJointSumLimits;
  export const prepareScanBoneRom = internalPrepareScanBoneRom;
  export const prepareScanJointRom = internalPrepareScanJointRom;
  export const prepareSphericalBoxMiss = internalPrepareSphericalBoxMiss;
  export const prepareToClinicalAngle = internalPrepareToClinicalAngle;
  export const prepareToRigAngle = internalPrepareToRigAngle;
  export const ROM_TOLERANCE = internalROM_TOLERANCE;
  export const SWING_TWIST_EDGE = internalSWING_TWIST_EDGE;
  export const swingConeAngle = internalSwingConeAngle;
  export const readJointRomConstraint = internalReadJointRomConstraint;
}
