import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairHem,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { styleHumanHair } from "../hair-catalogue/styleHumanHair";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { dressHumanHair } from "../hair-style/dressHumanHair";
import { levelHumanHairHem } from "../hair-style/levelHumanHairHem";
import { deriveHumanSeed } from "../skin-appearance/deriveHumanSeed";
import { HUMAN_HAIR_DENSITY } from "./HUMAN_HAIR_DENSITY";
import { HUMAN_HAIR_RADIUS } from "./HUMAN_HAIR_RADIUS";
import { HUMAN_HAIR_SOURCE_HEIGHT } from "./HUMAN_HAIR_SOURCE_HEIGHT";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { coverHumanHair } from "./coverHumanHair";
import { followHumanHairline } from "./followHumanHairline";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairSurface } from "./prepareHumanHairSurface";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { resolveHumanHairHelix } from "./resolveHumanHairHelix";
import { settleHumanScalpHair } from "./settleHumanScalpHair";
import { shadeHumanHair } from "./shadeHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A named cut is a design like any other. Its follicles stand at the density of a
 * full head inside a hairline that wavers. Of them a cut takes as many as its budget
 * of vertices holds and widens their hair by as much.
 *
 * A level cut that does not fit the head is grown all the same and named: hair that
 * reaches the shoulders lies on them, and hair rooted under the level is clipped short.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param authored Authored hair. What `settleHumanScalpHair` changes in it is
 *   grown, and its caller names that.
 * @param seed The person's seed. Omitted, the one of the skin.
 * @returns The cut, or null for a shaved scalp.
 */
export function prepareHumanHeadHair(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones" | "revision">,
  authored: IAutoMovieHumanScalpHair,
  seed: number = deriveHumanSeed(skin.revision),
  prepared?: IHumanHairPreparedSurface,
): IHumanScalpHair | null {
  const { hair }: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(
    authored,
  );
  if (hair.length === 0) return null;
  const findings: IHumanAppearanceFinding[] = [];
  const helix: IHumanHairHelix | null = resolveHumanHairHelix(hair.curl);
  const surface: IHumanHairPreparedSurface = prepared ??
    prepareHumanHairSurface(skin);
  const centre: AutoMovieVector3Tuple = surface.centre;
  const length: number = hair.length / 1000;
  const design: IAutoMovieHumanHairDesign = styleHumanHair(hair);
  // Authored on a square centimetre.
  const share: number = hair.density === undefined
    ? 1
    : 1e4 * hair.density / HUMAN_HAIR_DENSITY;
  const raised: number = (hair.recession ?? 0) / 1000;
  const line: ReturnType<typeof prepareHumanHairline> = typeof hair.hairline === "string"
    ? prepareHumanHairline(skin, hair.hairline, centre[1], raised)
    : followHumanHairline(hair.hairline, centre, raised);
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin,
    (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre, surface.height),
    share * HUMAN_HAIR_DENSITY,
    seed,
  );
  const strands: IHumanHairStrands = dressHumanHair(
    design,
    skin,
    surface,
    surface.shell,
    roots,
    VERTICES,
    length,
    helix,
    share,
    hair.fibreUm === undefined ? HUMAN_HAIR_RADIUS : hair.fibreUm / 2e6,
    surface.body,
  );
  const hem: IAutoMovieHumanHairHem | null = design.hem;
  if (hem !== null) {
    const { positions }: IHumanHairRoots = roots;
    if (positions.some((value: number, i: number): boolean => i % 3 === 1 && value - centre[1] <
      levelHumanHairHem(hem, surface.height, length, positions[i - 1]! - centre[0], positions[i + 1]! - centre[2])))
      findings.push({
        path: "hair.length",
        reason: `${hair.length} mm puts the level cut above part of the hairline. The hair rooted under it is clipped short.`,
      });
    if (
      strands.positions.some((value: number, i: number): boolean => i % 3 === 1 && value < surface.neck)
    )
      findings.push({
        path: "hair.length",
        reason: `${hair.length} mm puts the level cut under the shoulders. The hair lies on them.`,
      });
  }
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: strands.count,
    follicles: roots.count,
    findings,
    strands,
    shade,
    create: (blend: IHumanHairBlend | null = null): IHumanHairCover =>
      coverHumanHair(strands, shade, surface, blend),
  };
}

/**
 * Organic multi-frequency waver of the hairline, metres, scaled proportionally to head height:
 * macro (~2.4 mm) and mid (~1.2 mm) undulations plus fine (~0.9 mm) follicle-cluster irregularity
 * so the frontal edge never reads as a ruler-straight line.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the waver of its
 *   hairline, extended with head-scaled multi-frequency micro-irregularity
 */
function waver(
  point: AutoMovieVector3Tuple,
  centre: AutoMovieVector3Tuple,
  height: number,
): number {
  const scale: number = height / HUMAN_HAIR_SOURCE_HEIGHT;
  const invScale: number = 1000 / scale;
  const x: number = (point[2] - centre[2]) * invScale;
  const y: number = (point[1] - centre[1]) * invScale;
  const z: number = (point[0] - centre[0]) * invScale;
  const anterior: number = 0.35 +
    0.65 * U.smoothstepBetween(-0.02 * scale, 0.03 * scale, point[0] - centre[0]);
  return scale * anterior * (
    0.0024 * AutoMovieGeometryMath.sin(0.11 * x + 0.08 * z) +
    0.0012 * AutoMovieGeometryMath.sin(0.31 * x - 0.27 * y + 0.19 * z) +
    0.0009 * AutoMovieGeometryMath.sin(0.73 * x + 0.59 * y - 0.52 * z)
  );
}

/**
 * Vertices of one cut.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the most that it admits, 20,000
 *   hairs of 24 points
 */
const VERTICES: number = 2 * 24 * 20_000;
