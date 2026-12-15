import type {
  AutoMovieHumanSex,
  IAutoMovieGeometryError,
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadPlacement,
  IAutoMovieHumanNeckSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieHumanHeadLayout } from "../../../generation/head/face/AutoMovieHumanHeadLayout";
import { humanEarPlaceAboveTragion } from "../ear-place/humanEarPlaceAboveTragion";
import { humanFacePlanExponent } from "../face-plan/humanFacePlanExponent";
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
  const layout: ReturnType<typeof AutoMovieHumanHeadLayout.create> =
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
  const neck = placement.value;
  function top(ear: IAutoMovieHumanEar): number {
    return (
      tragion + humanEarPlaceAboveTragion(ear, sex) * layout.scale
    );
  }
  return {
    success: true,
    value: {
      neck,
      places: {
        tragion,
        ears: {
          left: top(inputs.head.earPair.left),
          right: top(inputs.head.earPair.right),
        },
        faceExponent: humanFacePlanExponent(inputs.head, sex),
        neckOriginal: neck,
      },
    },
  };
}
