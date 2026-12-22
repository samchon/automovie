import type {
  AutoMovieHumanSex,
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadPlacement,
  IAutoMovieHumanNeckSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadArcsTragionDrop } from "../head-arcs/humanHeadArcsTragionDrop";
import { humanHeadLayoutCreate } from "../head-layout/humanHeadLayoutCreate";
import { HUMAN_HEAD_MASS_PART_SPACING } from "../head-mass-part/HUMAN_HEAD_MASS_PART_SPACING";
import { humanHeadNeckLayoutCreate } from "../head-neck-layout/humanHeadNeckLayoutCreate";

/**
 * Prepare shared head placement and neck controls from the registered neck source.
 */
export function humanHeadPoseCreate(
  inputs: IAutoMovieHumanHeadInputs,
  sex: AutoMovieHumanSex,
  source: IAutoMovieHumanNeckSource.IOutput,
): IAutoMovieResult<IAutoMovieHumanHeadPlacement.IOutput, IAutoMovieGeometryError, null> {
  const layout: ReturnType<typeof humanHeadLayoutCreate> =
    humanHeadLayoutCreate(source, inputs);
  const tragion: number =
    layout.vertex -
    humanHeadArcsTragionDrop(inputs.head, sex) * layout.scale;
  const placement = humanHeadNeckLayoutCreate(
    layout,
    source.bottom[1],
    HUMAN_HEAD_MASS_PART_SPACING,
    tragion,
  );
  if (!placement.success) return { ...placement, value: null };
  return { success: true, value: { neck: placement.value, tragion } };
}
