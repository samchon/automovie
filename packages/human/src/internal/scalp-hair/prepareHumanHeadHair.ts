import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { styleHumanHair } from "../hair-catalogue/styleHumanHair";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { dressHumanHair } from "../hair-style/dressHumanHair";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { coverHumanHair } from "./coverHumanHair";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairShell } from "./prepareHumanHairShell";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { settleHumanScalpHair } from "./settleHumanScalpHair";
import { shadeHumanHair } from "./shadeHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A named cut is a design like any other. Its follicles stand at the density of a
 * full head inside a hairline that wavers. Of them a cut takes as many as its budget
 * of vertices holds and widens their hair by as much.
 *
 * A cut that does not fit the head is grown all the same and named: a bob that
 * reaches the shoulders lies on them, and hair rooted under its level is clipped short.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param authored Authored hair. What `settleHumanScalpHair` changes in it is
 *   grown, and its caller names that.
 * @returns The cut, or null for a shaved scalp.
 */
export function prepareHumanHeadHair(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  authored: IAutoMovieHumanScalpHair,
): IHumanScalpHair | null {
  const { hair }: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(authored);
  if (hair.length === 0) return null;
  const findings: IHumanAppearanceFinding[] = [];
  if (!isHumanHairlineShaped(hair.hairline))
    throw new Error("Expected a hairline with a boundary.");
  const helix: IHumanHairHelix | null = HUMAN_HAIR_HELICES[hair.curl]!;
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const length: number = hair.length / 1000;
  const design: IAutoMovieHumanHairDesign = styleHumanHair(hair);
  const share: number = (hair.density ?? FULL_DENSITY) / FULL_DENSITY;
  const line: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(
    skin, hair.hairline, centre[1], (hair.recession ?? 0) / 1000,
  );
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin, (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre), share * DENSITY,
  );
  const shell: IHumanHairShell = prepareHumanHairShell(cranium);
  const strands: IHumanHairStrands = dressHumanHair(
    design, skin, cranium, shell, roots, VERTICES, length, helix, share,
  );
  const under = (positions: Float64Array, level: number): boolean =>
    positions.some((value: number, i: number): boolean => i % 3 === 1 && value < level);
  if (hair.style === "bob" && under(roots.positions, centre[1] + cranium.height - length))
    findings.push({
      path: "hair.length",
      reason: `${hair.length} mm cuts the bob above part of its hairline. The hair rooted under the cut is clipped short.`,
    });
  if (hair.style === "bob" && under(strands.positions, cranium.neck))
    findings.push({
      path: "hair.length",
      reason: `${hair.length} mm is longer than a bob, which hangs at most to the shoulders. The hair lies on them.`,
    });
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: strands.count,
    follicles: roots.count,
    findings,
    strands,
    shade,
    create: (blend: IHumanHairBlend | null = null): IHumanHairCover =>
      coverHumanHair(strands, shade, centre, blend),
  };
}

/**
 * Waver of the hairline, metres: two crossed sines of 1.15 and 0.62 mm over the
 * forehead's width.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT),
 *   `hairline_distance`.
 */
function waver(point: AutoMovieVector3Tuple, centre: AutoMovieVector3Tuple): number {
  const x: number = 1000 * (point[2] - centre[2]);
  const y: number = 1000 * (point[1] - centre[1]);
  const z: number = 1000 * (point[0] - centre[0]);
  return 0.00115 * Math.sin(0.14 * x + 0.09 * z) +
    0.00062 * Math.sin(0.52 * y - 0.46 * z);
}

/**
 * Hairs on a square centimetre of a full head.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT): its
 *   125,000 hairs of a head, about this density on a grown scalp.
 */
const FULL_DENSITY: number = 200;

/** Follicles per square metre of a full head, one for each hair. */
const DENSITY: number = 2e6;

/**
 * Vertices of one cut.
 *
 * @reference Humanoit src/hair-studio/curves.js at ab8ca9cf (MIT): the most that it
 *   admits, 20,000 hairs of 24 points.
 */
const VERTICES: number = 2 * 24 * 20_000;
