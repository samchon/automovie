import { AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyBox,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanTrunkConnection,
  IAutoMovieHumanTrunkViewLaws,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanBodyBoxOf } from "../../body-anatomy/body-box/humanBodyBoxOf";
import { HUMAN_TRUNK_LANDMARKS_BUTTOCK } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_BUTTOCK";
import { HUMAN_TRUNK_LANDMARKS_FOLD_DROP } from "../trunk-landmarks/HUMAN_TRUNK_LANDMARKS_FOLD_DROP";
import { humanTrunkLandmarksAt } from "../trunk-landmarks/humanTrunkLandmarksAt";

/**
 * The views.
 *
 * @param measures The person's resolved measures, world mm.
 * @param crotch The crotch's height, calibration mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param laws The laws beyond the measures, in calibration mm.
 * @param amplitudes Retained breast/gluteal wall setbacks, calibration mm; actual local mass projections are separately owned by source wall and AP apex.
 * @returns The perineum and the sites by rising height.
 */
export function humanTrunkViewsOf(
  measures: IAutoMovieHumanBodyMeasures,
  crotch: number,
  scale: number,
  laws: IAutoMovieHumanTrunkViewLaws.ILaws,
  amplitudes: IAutoMovieHumanTrunkViewLaws.IOfAmplitudes,
  connection?: IAutoMovieHumanTrunkConnection.IDefinition,
): IAutoMovieHumanTrunkViews {
  const cervicale: number = measures.cervicaleHeight * scale;
  function at(share: number): number {
    return humanTrunkLandmarksAt(crotch, cervicale, share);
  }
  const boxes: Record<
    IAutoMovieHumanBodyBox.Level,
    IAutoMovieHumanBodyBox.IBox
  > = Object.fromEntries(
    humanBodyBoxOf(measures).map(
      (
        b: IAutoMovieHumanBodyBox.IBox,
      ): [IAutoMovieHumanBodyBox.Level, IAutoMovieHumanBodyBox.IBox] => [
        b.level,
        b,
      ],
    ),
  ) as Record<IAutoMovieHumanBodyBox.Level, IAutoMovieHumanBodyBox.IBox>;

  // Heights of the published sites.
  const buttock: number = at(HUMAN_TRUNK_LANDMARKS_BUTTOCK);
  const waist: number = measures.waistHeight * scale;
  const chest: number = laws.chest;
  const fold: number =
    chest - HUMAN_TRUNK_LANDMARKS_FOLD_DROP * (cervicale - crotch);
  const topHip: number = (buttock + waist) / 2;

  // A site from its height, half breadth, base depth and fullness, its
  // back on the back profile.
  function site(
    name: string,
    y: number,
    half: number,
    depth: number,
    fullness: IAutoMovieHumanTrunkViews.ISite["fullness"],
  ): IAutoMovieHumanTrunkViews.ISite {
    const back: number = laws.back(y);
    return { site: name, y, half, front: back + depth, back, fullness };
  }
  const topHipBox: IAutoMovieHumanTrunkViewLaws.IBox = laws.lumbar(
    measures.highHipCircumference * scale,
  );
  const underbust: IAutoMovieHumanTrunkViewLaws.IBox = laws.chestWall(
    measures.underbustCircumference * scale,
  );
  const ellipse: Extract<IAutoMovieHumanTrunkViews.IFullness, { type: "shoulder" }> = {
    type: "shoulder",
    shoulder: AutoMovieGeometryViewSection.ELLIPSE,
  };

  const sites: IAutoMovieHumanTrunkViews.ISite[] = [
    {
      ...site(
        "buttock",
        buttock,
        (boxes.hip.breadth * scale) / 2,
        boxes.hip.depth * scale - amplitudes.gluteal,
        ellipse,
      ),
      back: laws.back(buttock) + amplitudes.gluteal,
      front: laws.back(buttock) + measures.buttockDepth * scale,
    },
    site("topHip", topHip, topHipBox.breadth / 2, topHipBox.depth, {
      type: "girth",
      girth: measures.highHipCircumference * scale,
    }),
    site(
      "waist",
      waist,
      (boxes.waist.breadth * scale) / 2,
      boxes.waist.depth * scale,
      { type: "girth", girth: boxes.waist.tape * scale },
    ),
    site("underbust", fold, underbust.breadth / 2, underbust.depth, {
      type: "girth",
      girth: measures.underbustCircumference * scale,
    }),
    site(
      "chest",
      chest,
      (boxes.chest.breadth * scale) / 2,
      boxes.chest.depth * scale - amplitudes.breast,
      ellipse,
    ),
    ...laws.upper.map(
      (
        u: IAutoMovieHumanTrunkViewLaws.ILaws["upper"][number],
      ): IAutoMovieHumanTrunkViews.ISite => {
        const back: number = u.back ?? laws.back(u.y);

        // The whole-skin table includes the breast envelope. Continue
        // bare chest depth into the axilla attachment rather than
        // counting that envelope as wall again. This constant-depth
        // thorax transfer is a construction convention, not a measurement.
        const front: number =
          u.site === "axilla" && amplitudes.breast > 0
            ? back + boxes.chest.depth * scale - amplitudes.breast
            : u.front;
        return {
          site: u.site,
          y: u.y,
          half: u.half,
          front,
          back,
          fullness: { type: "shoulder", shoulder: u.shoulder },
        };
      },
    ),
  ];
  const backProfile: NonNullable<IAutoMovieHumanTrunkViews["backProfile"]> =
    [];
  for (const row of laws.backStations ?? []) {
    if (
      row.y <= sites[0]!.y || row.y >= sites.at(-1)!.y ||
      sites.some(
        (s: IAutoMovieHumanTrunkViews.ISite): boolean => s.y === row.y,
      )
    )
      continue;
    const right: number = sites.findIndex(
      (s: IAutoMovieHumanTrunkViews.ISite): boolean => s.y > row.y,
    );
    const a: IAutoMovieHumanTrunkViews.ISite = sites[right - 1]!;
    const b: IAutoMovieHumanTrunkViews.ISite = sites[right]!;
    const share: number = (row.y - a.y) / (b.y - a.y);
    const offset: number =
      (1 - share) * (a.back - laws.back(a.y)) +
      share * (b.back - laws.back(b.y));
    backProfile.push({
      site: row.site,
      y: row.y,
      back: laws.back(row.y) + offset,
    });
  }
  return {
    perineum: { y: crotch, x: laws.perineum },
    sites,
    backProfile,
    ...(connection === undefined ? {} : { connection }),
  };
}
