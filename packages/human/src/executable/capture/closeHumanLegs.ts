import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_MEASURE_PLANES } from "../../internal/measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasureStance } from "../../internal/measure-landmarks/IHumanMeasureStance";
import { partHumanLegs } from "../../internal/profile-loft/limb/partHumanLegs";
import type { IHumanCaptureStand } from "./IHumanCaptureStand";

/** Height of a joint and its way from the middle of the body, mm. */
interface IJoint {
  readonly height: number;
  readonly aside: number;
}

/**
 * How the legs of a relaxed standing person hold thigh and foot, in degrees.
 *
 * The skin is bound with the legs spread. Each leg turns inwards about its hip until the ankle stands under
 * the hip joint, or until the skins of both legs meet in the middle, whichever comes first. The foot turns
 * back by as much, so its sole stays level.
 *
 * Derived: people put the middles of their heels 170 mm apart, as far as their hip joints lie from each
 * other. A leg is as round as its tapes, and flat where it already lies against the other one.
 *
 * @reference McIlroy and Maki 1997, "Preferred placement of the feet during quiet stance", Clin Biomech 12:66-70,
 *   abstract: 262 people, 0.17 m between the middles of the heels.
 *
 * @param measures Resolved measures of the body, mm.
 * @param joints Joints of one leg in the posture in which the skin is bound.
 */
export function closeHumanLegs(
  measures: Pick<IAutoMovieHumanBodyMeasures, "glutealFurrowHeight" | "inseam" | "midpatellaHeight" | "calfHeight"
    | "thighCircumference" | "kneeCircumference" | "calfCircumference" | "ankleCircumference">,
  { hip, knee, ankle }: Readonly<Record<"hip" | "knee" | "ankle", IJoint>>,
): Pick<IHumanCaptureStand, "UpperLeg" | "Foot"> {
  const { asin, atan2, hypot }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const [upper, middle, lower]: readonly AutoMovieVector3Tuple[] = [hip, knee, ankle].map(({ aside, height }) => [aside, height, 0]);
  const stance: IHumanMeasureStance = { joints: { leftUpperLeg: upper!, leftLowerLeg: middle!, leftFoot: lower! } };
  const fold: number = HUMAN_MEASURE_PLANES.thighCircumference(stance, measures).point[1];
  const plane: ReturnType<typeof partHumanLegs> = partHumanLegs(measures.thighCircumference, fold, upper!, lower!);
  /** The tapes of the leg downwards. */
  const tapes: readonly (readonly [height: number, girth: number])[] = [
    [fold, measures.thighCircumference], [HUMAN_MEASURE_PLANES.kneeCircumference(stance, measures).point[1], measures.kneeCircumference],
    [measures.calfHeight, measures.calfCircumference], [ankle.height, measures.ankleCircumference],
  ];
  /** Greatest turn at which the inner side of the leg stays outside of the middle at a height. */
  const turnAt = (height: number, girth: number): number => {
    const [from, to]: readonly [IJoint, IJoint] = height > knee.height ? [hip, knee] : [knee, ankle];
    const aside: number = from.aside + (to.aside - from.aside) * (from.height - height) / (from.height - to.height);
    const least: number = Math.min(aside - plane(height), girth / (2 * Math.PI));
    const way: number = hypot(aside - hip.aside, hip.height - height);
    return atan2(aside - hip.aside, hip.height - height) - asin(Math.max(-1, (least - hip.aside) / way));
  };
  const turn: number = Math.min(
    atan2(ankle.aside - hip.aside, hip.height - ankle.height),
    ...tapes.slice(1).flatMap(([low, below], i) => Array.from({ length: LEVELS + 1 }, (_, k) => {
      const [high, above]: readonly [number, number] = tapes[i]!;
      return turnAt(high + (low - high) * k / LEVELS, above + (below - above) * k / LEVELS);
    })),
  );
  const lean = (from: IJoint, to: IJoint): number => atan2(to.aside - from.aside, from.height - to.height) - turn;
  return { UpperLeg: lean(hip, knee) * 180 / Math.PI, Foot: 0 - lean(knee, ankle) * 180 / Math.PI };
}

/** Parts of the way between two tapes at which the legs are held apart, some 4 cm each. */
const LEVELS: number = 8;
