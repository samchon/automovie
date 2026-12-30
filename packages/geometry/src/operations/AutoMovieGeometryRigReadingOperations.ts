/**
 * What a declared rig says of its links, joints, channels, couplings and shares, and every fault in it.
 *
 * A rig that is only drawn and one that is moved are read by the same laws. Each fault stands in a
 * report with its place, what is admitted there and how to mend it. The tests of single values
 * serve every other reader of a declaration as well.
 *
 * @module
 */
export { PLACEMENT_ACCURACY } from "../internal/built-environment-limits/PLACEMENT_ACCURACY";
export { DIRECTION_NAMES } from "../internal/rig-reading/DIRECTION_NAMES";
export { IDENTITY } from "../internal/rig-reading/IDENTITY";
export type { IModelTree } from "../internal/rig-reading/IModelTree";
export type { INumberBounds } from "../internal/rig-reading/INumberBounds";
export type { IOpenRig } from "../internal/rig-reading/IOpenRig";
export type { IReadingFinding } from "../internal/rig-reading/IReadingFinding";
export type { IReadingRemedy } from "../internal/rig-reading/IReadingRemedy";
export type { IReadingReport } from "../internal/rig-reading/IReadingReport";
export type { IRigLaws } from "../internal/rig-reading/IRigLaws";
export type { IRigLayout } from "../internal/rig-reading/IRigLayout";
export type { IRigNames } from "../internal/rig-reading/IRigNames";
export type { IRigPart } from "../internal/rig-reading/IRigPart";
export type { IRigSolidPlace } from "../internal/rig-reading/IRigSolidPlace";
export { ROUNDING } from "../internal/rig-reading/ROUNDING";
export type { ReadingPath } from "../internal/rig-reading/ReadingPath";
export { UNIT_TOLERANCE } from "../internal/rig-reading/UNIT_TOLERANCE";
export { addFinding } from "../internal/rig-reading/addFinding";
export { chartSymmetries } from "../internal/rig-reading/chartSymmetries";
export { checkDirection } from "../internal/rig-reading/checkDirection";
export { checkNumber } from "../internal/rig-reading/checkNumber";
export { checkRange } from "../internal/rig-reading/checkRange";
export { checkRigHold } from "../internal/rig-reading/checkRigHold";
export { checkRising } from "../internal/rig-reading/checkRising";
export { checkRotation } from "../internal/rig-reading/checkRotation";
export { findRigCoordinate } from "../internal/rig-reading/findRigCoordinate";
export { findRigCoordinates } from "../internal/rig-reading/findRigCoordinates";
export { groupRigNumbers } from "../internal/rig-reading/groupRigNumbers";
export { modelTree } from "../internal/rig-reading/modelTree";
export { numberRigNames } from "../internal/rig-reading/numberRigNames";
export { openReport } from "../internal/rig-reading/openReport";
export { projectHalfTurnAxis } from "../internal/rig-reading/projectHalfTurnAxis";
export { readRigFrame } from "../internal/rig-reading/readRigFrame";
export { readRigLaws } from "../internal/rig-reading/readRigLaws";
export { refuseName } from "../internal/rig-reading/refuseName";
export { resolveJointMotion } from "../internal/rig-reading/resolveJointMotion";
