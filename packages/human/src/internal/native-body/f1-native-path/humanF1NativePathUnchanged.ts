import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanMaterialPathMap } from "../../kinematics/material-path/humanMaterialPathMap";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";

/**
 * Whether a family's runs at the person are the reference's, number for number: its path is then the placed path itself.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The material map of equal runs is the one shared identity object.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One identity comparison.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No tolerance: a run that differs in its last bit is a changed run.
 * @evidence contracts/development/implementation.md#efficient-algorithms Two path preparations, no path object is built.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure predicate coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains nothing.
 * @evidence contracts/development/common.md#meaningful-documentation States what unchanged means.
 */
export function humanF1NativePathUnchanged(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily): boolean {
  return humanMaterialPathMap(prior, placed) === humanPathRunsIdentity;
}
