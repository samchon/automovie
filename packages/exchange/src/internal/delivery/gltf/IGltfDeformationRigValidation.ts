/** Validated deformation rig dimensions derived from its five static tables. */
export interface IGltfDeformationRigValidation {
  /** Number of leading identity-mapped control joints J. */
  readonly controlJointCount: number;
  /** Total number of deformation joints D = J + helperCount. */
  readonly deformationJointCount: number;
  /** Whether the rig carries helper joints (D > J). */
  readonly hasHelperJoints: boolean;
}
