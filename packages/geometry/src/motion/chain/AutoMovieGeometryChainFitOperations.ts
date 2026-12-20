import { clinicalDeviation as clinicalDeviationOwner } from "../../internal/pose-resolution/clinicalDeviation";
import type { IDistalEndSwivelArcsProps as IDistalEndSwivelArcsPropsOwner } from "../../internal/joint-rom/IDistalEndSwivelArcsProps";
import type { IHingedArmSolve as IHingedArmSolveOwner } from "../../internal/two-bone-reach/IHingedArmSolve";
import type { IImmobileAxisSwivelsProps as IImmobileAxisSwivelsPropsOwner } from "../../internal/joint-rom/IImmobileAxisSwivelsProps";
import type { IPreparedRigReaders as IPreparedRigReadersOwner } from "../../internal/kinematics/forward-kinematics/IPreparedRigReaders";
import type { ISwivelJoint as ISwivelJointOwner } from "../../internal/joint-rom/ISwivelJoint";
import type { NeutralChildDirection as NeutralChildDirectionOwner } from "../../internal/kinematics/forward-kinematics/NeutralChildDirection";
import { prepareAdmitPreparedSkeletonPoseSource as prepareAdmitPreparedSkeletonPoseSourceOwner } from "../../internal/kinematics/forward-kinematics/prepareAdmitPreparedSkeletonPoseSource";
import { prepareBoneMap as prepareBoneMapOwner } from "../../internal/motion-retargeting/prepareBoneMap";
import { prepareBoxExcludedSwivels as prepareBoxExcludedSwivelsOwner } from "../../internal/joint-rom/prepareBoxExcludedSwivels";
import { prepareBoxLeastSwivels as prepareBoxLeastSwivelsOwner } from "../../internal/joint-rom/prepareBoxLeastSwivels";
import { prepareChainFitWorkspace as prepareChainFitWorkspaceOwner } from "../../internal/motion-chain/prepareChainFitWorkspace";
import { prepareDistalEndSwivelArcs as prepareDistalEndSwivelArcsOwner } from "../../internal/joint-rom/prepareDistalEndSwivelArcs";
import { prepareDistalEndSwivelMiss as prepareDistalEndSwivelMissOwner } from "../../internal/joint-rom/prepareDistalEndSwivelMiss";
import { prepareDistalEndSwivelNearest as prepareDistalEndSwivelNearestOwner } from "../../internal/joint-rom/prepareDistalEndSwivelNearest";
import { prepareHingedArmArticulation as prepareHingedArmArticulationOwner } from "../../internal/hinged-arm-articulation/prepareHingedArmArticulation";
import { prepareHingedSwivelFeasible as prepareHingedSwivelFeasibleOwner } from "../../internal/joint-rom/prepareHingedSwivelFeasible";
import { prepareImmobileAxisSwivels as prepareImmobileAxisSwivelsOwner } from "../../internal/joint-rom/prepareImmobileAxisSwivels";
import { prepareRotatedJointRomScan as prepareRotatedJointRomScanOwner } from "../../internal/joint-rom/prepareRotatedJointRomScan";
import { prepareSolveChainFit as prepareSolveChainFitOwner } from "../../internal/motion-chain/prepareSolveChainFit";

/** Shared frame, swivel and range operations used by chain fitting and pose resolution. */
export namespace AutoMovieGeometryChainFitOperations {
  export const clinicalDeviation = clinicalDeviationOwner;
  export type IDistalEndSwivelArcsProps = IDistalEndSwivelArcsPropsOwner;
  export type IHingedArmSolve = IHingedArmSolveOwner;
  export type IImmobileAxisSwivelsProps = IImmobileAxisSwivelsPropsOwner;
  export type IPreparedRigReaders = IPreparedRigReadersOwner;
  export type ISwivelJoint = ISwivelJointOwner;
  export type NeutralChildDirection = NeutralChildDirectionOwner;
  export const prepareAdmitPreparedSkeletonPoseSource = prepareAdmitPreparedSkeletonPoseSourceOwner;
  export const prepareBoneMap = prepareBoneMapOwner;
  export const prepareBoxExcludedSwivels = prepareBoxExcludedSwivelsOwner;
  export const prepareBoxLeastSwivels = prepareBoxLeastSwivelsOwner;
  export const prepareChainFitWorkspace = prepareChainFitWorkspaceOwner;
  export const prepareDistalEndSwivelArcs = prepareDistalEndSwivelArcsOwner;
  export const prepareDistalEndSwivelMiss = prepareDistalEndSwivelMissOwner;
  export const prepareDistalEndSwivelNearest = prepareDistalEndSwivelNearestOwner;
  export const prepareHingedArmArticulation = prepareHingedArmArticulationOwner;
  export const prepareHingedSwivelFeasible = prepareHingedSwivelFeasibleOwner;
  export const prepareImmobileAxisSwivels = prepareImmobileAxisSwivelsOwner;
  export const prepareRotatedJointRomScan = prepareRotatedJointRomScanOwner;
  export const prepareSolveChainFit = prepareSolveChainFitOwner;
}
