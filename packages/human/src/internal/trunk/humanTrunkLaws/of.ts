import type { IAutoMovieHumanBackProfile, IAutoMovieHumanBodyMeasures, IAutoMovieHumanReferenceOutlineTypes, IAutoMovieHumanTrunkLaws, IAutoMovieHumanTrunkViewLaws } from "@automovie/interface";
import { AutoMovieHumanBackProfile } from "../../../generation/AutoMovieHumanBackProfile";
import { AutoMovieHumanChestWall } from "../../../generation/AutoMovieHumanChestWall";
import { AutoMovieHumanLumbarSection } from "../../../generation/AutoMovieHumanLumbarSection";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

export function of(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  crotch: number,
  pending: IAutoMovieHumanTrunkLaws.IPending,
): IAutoMovieHumanTrunkViewLaws.ILaws {
  const profile: IAutoMovieHumanBackProfile.IProfile =
    AutoMovieHumanBackProfile.of(measures);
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
    backStations: AutoMovieHumanReferenceOutlines.TRUNK.rows.map(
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
        : AutoMovieHumanReferenceOutlines.at(
            AutoMovieHumanReferenceOutlines.TRUNK,
            "back",
            (y - crotch) / (top - crotch),
          ) * stature),
    lumbar: (girth: number): IAutoMovieHumanTrunkViewLaws.IBox =>
      scaled(AutoMovieHumanLumbarSection.box(measures, girth / scale)),
    chestWall: (girth: number): IAutoMovieHumanTrunkViewLaws.IBox =>
      scaled(AutoMovieHumanChestWall.box(measures, girth / scale)),
    perineum: pending.perineum,
    upper: pending.upper,
  };
}
