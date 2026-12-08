import type {
  IAutoMovieHumanFootPart,
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanSiteDefinitionOf } from "../../calibration/site-definition/humanSiteDefinitionOf";
import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanFootPartSource } from "./humanFootPartSource";

/**
 * Prepare the final original part; preserve every unmodified edge function
 * when dorsal-only stations are added. The optional base must be the
 * unmodified preparation of this same input.
 *
 * @evidence contracts/common.md#principled-implementation Replaces only front.positive on the original prepared part; emission stations union the old layers and dorsal knots without resampling any other original.
 * @evidence contracts/common.md#clear-and-simple-design One final part and its matching canonical-axis view serve parent readings, metrics and lofting.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not add global sites, rerun lateral/medial interpolation or use a mesh to infer the replacement.
 * @evidence contracts/common.md#meaningful-documentation States same-input base ownership and the distinction between edge source knots and emission stations.
 * @evidence contracts/performance.md#efficient-algorithms Performs one shared definition preparation unless supplied, then O(n log n) finite station union and view unit conversion.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses the same-input base when the dorsal author already needed it; the returned final preparation owns subsequent source reads and loft.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned final records and borrows unchanged edge objects from the same original definition; no persistent cache exists.
 */
export function humanFootPartDefine(
  input: IAutoMovieHumanFootPart.IInput,
  base?: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanSourceDefinition {
  const declaration: IAutoMovieHumanSectionSource = humanFootPartSource(input);
  const prepared: IAutoMovieHumanSourceDefinition =
    base ?? humanSiteDefinitionOf(declaration);
  if (prepared.part === null || input.dorsal === undefined) return prepared;
  const part: IAutoMovieViewPart = {
    ...prepared.part,
    front: { ...prepared.part.front, positive: input.dorsal },
    stations: [
      ...new Set([
        ...prepared.part.stations,
        ...input.dorsal.knots.map(
          (knot: IAutoMovieViewPart.IKnot): number => knot.station,
        ),
      ]),
    ].sort((a: number, b: number): number => a - b),
  };
  return {
    part,
    view: humanConstructionViewOf(part, declaration.axis),
    diagnostics: prepared.diagnostics,
  };
}
