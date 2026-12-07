import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanF1NativeLawPrepare } from "./humanF1NativeLawPrepare";

/**
 * Generate only the actual trunk/breast definitions needed by the shared tape solve.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The same closed builder generates both families for full assembly and tape inversion. Its tape arm returns before other root, hand, head-appendage or digit construction.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure A closed narrow request returns two actual owned families; no full assembly, late source replacement or hidden solve exists.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Does not build other candidate families or lofts. Authored immutable calibration remains separate from candidate construction; absent required source controls are refused.
 * @evidence contracts/development/common.md#meaningful-documentation Fixed accepted skeleton planes, mm fields and the bare tape consumer's relief exclusion remain explicit.
 * @evidence contracts/development/implementation.md#efficient-algorithms Two family-control/feature passes and their shared source targets replace the former eager complete-figure preparation; native evaluation and sampling remain downstream costs.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The caller supplies one original bank shared by all candidates, and full generation consumes these same original definitions rather than a second solver law.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned two families retain invocation-owned readers and borrowed original controls only.
 */
export function humanF1NativeLawTapeFamilies(
  fields: IAutoMovieHumanF1NativeLaw.ITapeFields,
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.ITapeFamilies {
  return humanF1NativeLawPrepare(original, originals).tapeFamilies(fields);
}
