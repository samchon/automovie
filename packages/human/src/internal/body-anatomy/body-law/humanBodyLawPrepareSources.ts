import type {
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodySources,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanParameters,
  IAutoMovieHumanTrunkInputs,
} from "@automovie/interface";

import { humanBodyPreparationPrepareSources } from "../body-preparation/humanBodyPreparationPrepareSources";
import { humanBodyPreparationTrunkInputs } from "../body-preparation/humanBodyPreparationTrunkInputs";
import { humanBodyLawHeadInputs } from "./humanBodyLawHeadInputs";
import { humanBodyLawLimbInputs } from "./humanBodyLawLimbInputs";

/**
 * Resolve direct common anatomical definitions and explicit original
 * factories. Required neck constraints remain inside this call; requesting a
 * head, trunk constraint, raw chain or production assembly owns its
 * additional work.
 *
 * @param params Public input.
 * @returns Common local boundary/world frame and explicit family requests; no
 *   completed head, whole bind or tree.
 * @evidence contracts/common.md#principled-implementation Shares actual input/datum/section definitions with both original factories and explicit production completion.
 * @evidence contracts/common.md#clear-and-simple-design Separates common constraints, requested original families, placement completion and solid realization.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses actual production inputs and builders without substitute geometry, fixtures or fake completion.
 * @evidence contracts/common.md#meaningful-documentation Separates source diagnostics and anatomical placement from final joins and skin.
 * @evidence contracts/performance.md#efficient-algorithms Prepares actual common neck controls and their complete boundary; head calipers, trunk solve, body bones and raw remain explicit requests with separately observed costs.
 * @evidence contracts/performance.md#reuse-equivalent-work Full production completes these same definitions and explicit factories; no original reader acquires a whole neighbour to obtain a boundary.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned records and retains no person or generated body globally.
 */
export function humanBodyLawPrepareSources(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodySources.IOriginal {
  const definitions: IAutoMovieHumanBodyLaw.ILimbInputs = humanBodyLawLimbInputs(
    params,
  );
  const inputs: IAutoMovieHumanLegConstruction.IInputs = definitions.legs;
  const head: IAutoMovieHumanHeadInputs = humanBodyLawHeadInputs(params);
  const trunkInputs: IAutoMovieHumanTrunkInputs =
    humanBodyPreparationTrunkInputs(params, inputs);
  return humanBodyPreparationPrepareSources({
    params,
    limbs: definitions,
    headInputs: head,
    trunkInputs,
  });
}
