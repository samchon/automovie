import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanLegMassPrior,
  IAutoMovieHumanLegWalk,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT";
import { HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT";
import { humanReferenceOutlinesAt } from "../../body-anatomy/reference-outlines/humanReferenceOutlinesAt";
import { humanLegSitesCalf } from "../../calibration/leg-sites/humanLegSitesCalf";
import { humanLegSectionProportionBox } from "../../root-attachment/leg-section-proportion/humanLegSectionProportionBox";
import { HUMAN_LEG_BONES_HIP } from "../leg-bones/HUMAN_LEG_BONES_HIP";
import { HUMAN_LEG_GIRTH_THIGH } from "../leg-girth/HUMAN_LEG_GIRTH_THIGH";
import { HUMAN_LEG_MASS_PRIOR_SHANK } from "../leg-mass-prior/HUMAN_LEG_MASS_PRIOR_SHANK";
import { HUMAN_LEG_MASS_PRIOR_THIGH } from "../leg-mass-prior/HUMAN_LEG_MASS_PRIOR_THIGH";
import { humanSuprapatellaHeight } from "../suprapatella/humanSuprapatellaHeight";
import { HUMAN_LEG_LAWS_MIDPATELLA } from "./HUMAN_LEG_LAWS_MIDPATELLA";

/**
 * One leg's site laws.
 *
 * @param measures The person's resolved measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param knee The knee centre's height, calibration mm, placing the segment-share prior rows.
 * @param malleolus The lateral malleolus' height, calibration mm.
 * @param ankle The ankle's least girth's height, calibration mm (pending law).
 * @param crotch The crotch's height, calibration mm, the top of the span the leg's section estimate is read on.
 * @param side The leg, whose lateral side is `+Z` on the left and `-Z` on the right.
 * @returns The law per site of `AutoMovieHumanLegWalk.SITES`.
 */
export function humanLegLawsOf(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  knee: number,
  malleolus: number,
  ankle: number,
  crotch: number,
  side: "left" | "right",
): IAutoMovieHumanLegWalk.ILaw {
  const female: boolean = measures.sex === AutoMovieHumanSex.Female;
  const patella: number =
    HUMAN_LEG_LAWS_MIDPATELLA[female ? 0 : 1] * measures.stature * scale;
  const hip: number = HUMAN_LEG_BONES_HIP * measures.stature * scale;
  const rows: IOfRow[] = [
    ...HUMAN_LEG_MASS_PRIOR_THIGH.map(
      (
        row: IAutoMovieHumanLegMassPrior.IRow,
      ): { height: number; value: number } => ({
        height: hip + row.share * (knee - hip),
        value: row.front,
      }),
    ),
    ...HUMAN_LEG_MASS_PRIOR_SHANK.map(
      (
        row: IAutoMovieHumanLegMassPrior.IRow,
      ): { height: number; value: number } => ({
        height: knee + row.share * (malleolus - knee),
        value: row.front,
      }),
    ),
  ].sort(
    (a: { height: number }, b: { height: number }): number =>
      a.height - b.height,
  );
  const skin: IAutoMovieNaturalCubicSpline =
    AutoMovieGeometryNaturalSpline.create(
      rows.map((row: { height: number }): number => row.height),
      rows.map((row: { value: number }): number => row.value),
    );
  function frontShare(height: number): number {
    return AutoMovieGeometryNaturalSpline.evaluate(
      skin,
      Math.max(rows[0]!.height, Math.min(rows.at(-1)!.height, height)),
    );
  }
  function lateral(height: number): number {
    return height >= knee
      ? humanReferenceOutlinesAt(
          HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT,
          "lateral",
          (height - knee) / (crotch - knee),
        )
      : humanReferenceOutlinesAt(
          HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT,
          "lateral",
          (height - malleolus) / (knee - malleolus),
        );
  }

  // A site's box from its girth: the breadth over depth at the site's share of
  // the ankle-to-crotch span (`AutoMovieHumanLegSectionProportion`).
  function law(
    height: number,
    girth: number,
  ): IAutoMovieHumanLegWalk.ISiteLaw {
    const span: number = (height - malleolus) / (crotch - malleolus);
    const box: IOfBox = humanLegSectionProportionBox(girth, span);
    const front: number = frontShare(height);
    const out: number = lateral(height) * box.breadth;
    const inward: number = box.breadth - out;
    const [plus, minus]: [number, number] =
      side === "left" ? [out, inward] : [inward, out];
    return {
      height,
      edges: [box.depth * front, plus, -box.depth * (1 - front), -minus],
      girth,
    };
  }
  const laws: Record<string, IAutoMovieHumanLegWalk.ISiteLaw> = {
    thigh: law(
      measures.glutealFurrowHeight * scale,
      measures.thighCircumference * scale,
    ),
    lowerThigh: law(
      humanSuprapatellaHeight(measures) * scale,
      measures.lowerThighCircumference * scale,
    ),
    knee: law(patella, measures.kneeCircumference * scale),
    calf: law(
      humanLegSitesCalf(
        measures,
        malleolus / scale,
        patella / scale,
      ) * scale,
      measures.calfCircumference * scale,
    ),
    ankle: law(ankle, measures.ankleCircumference * scale),
  };
  // The thigh's girth ratios author intermediate shape at their hip-to-knee
  // shares, each over the ratio at the thigh tape's own share, so the tape
  // keeps its place on the profile. The public thigh and lower-thigh sites
  // take precedence.
  const profile: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
    HUMAN_LEG_GIRTH_THIGH.map(([share]: readonly [number, number]): number => share),
    HUMAN_LEG_GIRTH_THIGH.map(([, ratio]: readonly [number, number]): number => ratio),
  );
  const tapeShare: number = (laws.thigh!.height - hip) / (knee - hip);
  const tapeRatio: number = AutoMovieGeometryNaturalSpline.evaluate(
    profile,
    Math.max(HUMAN_LEG_GIRTH_THIGH[0]![0], Math.min(HUMAN_LEG_GIRTH_THIGH.at(-1)![0], tapeShare)),
  );
  const intermediate: string[] = [];
  for (const [share, ratio] of HUMAN_LEG_GIRTH_THIGH) {
    const height: number = hip + share * (knee - hip);
    if (height >= laws.thigh!.height || height <= laws.lowerThigh!.height)
      continue;
    const site: string = `shape.thigh.${share}`;
    laws[site] = law(height, (ratio / tapeRatio) * measures.thighCircumference * scale);
    intermediate.push(site);
  }
  const resolve: IAutoMovieHumanLegWalk.ILaw = (
    site: string,
  ): IAutoMovieHumanLegWalk.ISiteLaw => {
    const found: IAutoMovieHumanLegWalk.ISiteLaw | undefined = laws[site];
    if (found === undefined) throw new Error(`No leg law at the site ${site}`);
    return found;
  };
  return Object.assign(resolve, { intermediate });
}

interface IOfRow {
  height: number;
  value: number;
}

interface IOfBox {
  breadth: number;
  depth: number;
}
