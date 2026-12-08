import type {
  IAutoMovieHumanBackProfile,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
  IAutoMovieHumanTrunkLaws,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_TRUNK } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_TRUNK";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { humanChestWallBox } from "../../chest/chest-wall/humanChestWallBox";
import { humanBackProfileOf } from "../../shape-curves/back-profile/humanBackProfileOf";
import { humanLumbarSectionBox } from "../lumbar-section/humanLumbarSectionBox";

/**
 * The trunk's laws for a person.
 *
 * @param measures The person's resolved measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param crotch The crotch's height, calibration mm, where the table's span starts.
 * @param pending The values still owed by laws.
 * @returns The laws `AutoMovieHumanTrunkViews.of` reads.
 */
export function humanTrunkLawsOf(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  crotch: number,
  pending: IAutoMovieHumanTrunkLaws.IPending,
): IAutoMovieHumanTrunkViewLaws.ILaws {
  const profile: IAutoMovieHumanBackProfile.IProfile =
    humanBackProfileOf(measures);
  const top: number = measures.cervicaleHeight * scale;
  const stature: number = measures.stature * scale;
  function scaled(b: {
    breadth: number;
    depth: number;
  }): IAutoMovieHumanTrunkViewLaws.IBox {
    return {
      breadth: b.breadth * scale,
      depth: b.depth * scale,
    };
  }
  return {
    chest: pending.chest,
    backStations: HUMAN_REFERENCE_OUTLINES_TRUNK.rows.map(
      (
        row: IAutoMovieHumanReferenceOutlineTypes.IRow,
      ): { site: string; y: number } => ({
        site: `back.shape.${row.share}`,
        y: crotch + row.share * (top - crotch),
      }),
    ),
    back: (y: number): number =>
      pending.cervicale +
      (y >= top
        ? profile.at(y / scale)[0] * scale
        : humanReferenceOutlinesAt(
            HUMAN_REFERENCE_OUTLINES_TRUNK,
            "back",
            (y - crotch) / (top - crotch),
          ) * stature),
    lumbar: (girth: number): IAutoMovieHumanTrunkViewLaws.IBox =>
      scaled(humanLumbarSectionBox(measures, girth / scale)),
    chestWall: (girth: number): IAutoMovieHumanTrunkViewLaws.IBox =>
      scaled(humanChestWallBox(measures, girth / scale)),
    perineum: pending.perineum,
    upper: pending.upper,
  };
}
