import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairCut } from "./IHumanHairCut";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { growHumanHair } from "./growHumanHair";
import { hangHumanHair } from "./hangHumanHair";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairShell } from "./prepareHumanHairShell";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { shadeHumanHair } from "./shadeHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A crop and a short cut take the stages of HumanGenProc's
 * crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT): follicles at 0.82
 * per square millimetre inside a hairline that wavers, combed and locked. Of
 * the follicles a cut takes as many as its budget of vertices holds, a leading
 * share as the source's portrait pass takes every second, and widens their
 * hair by as much. A bob hangs from its part as Humanoit's does.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param hair Authored hair.
 * @returns The cut, or null for a shaved scalp.
 * @throws {RangeError} For every unsupported field together, before any surface
 *   query, or for a cut that does not fit the head.
 */
export function prepareHumanHeadHair(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  hair: IAutoMovieHumanScalpHair,
): IHumanScalpHair | null {
  // Refuse before the cranial index, the costly step of a new cut.
  const refusals: string[] = listHumanScalpHairRefusals(hair);
  if (refusals.length !== 0) throw new RangeError(refusals.join(" "));
  if (hair.length === 0) return null;
  if (!isHumanHairlineShaped(hair.hairline))
    throw new Error("Expected an admitted hairline.");
  const helix: IHumanHairHelix | null = HUMAN_HAIR_HELICES[hair.curl]!;
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const length: number = hair.length / 1000;
  const hem: number | null = hair.style === "bob"
    ? centre[1] + cranium.height - length
    : null;
  const shoulders: string = `hair.length ${hair.length} mm reaches the shoulders.`;
  if (hem !== null && hem < cranium.neck) throw new RangeError(shoulders);

  const line: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(skin, hair.hairline, centre[1]);
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin,
    (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre),
    DENSITY,
  );
  if (hem !== null)
    for (let i: number = 1; i < roots.positions.length; i += 3)
      if (roots.positions[i]! <= hem)
        throw new RangeError(`hair.length ${hair.length} mm cuts the bob above part of its hairline.`);

  const shell: IHumanHairShell = prepareHumanHairShell(cranium);
  const points: number = countPoints(length, helix, hem !== null);
  const room: number = Math.floor(VERTICES / (2 * points));
  const strands: IHumanHairStrands = hem !== null
    ? hangHumanHair(cranium, shell, Math.min(BOB, room), points, hem, helix)
    : growHumanHair(
      cranium, shell, roots, Math.min(roots.count, room),
      { style: hair.style as IHumanHairCut["style"], length, helix, points },
    );
  const { count, positions, radii }: IHumanHairStrands = strands;
  // Longer hair would lie on shoulders that move apart from the head.
  for (let i: number = 1; i < positions.length; i += 3)
    if (positions[i]! < cranium.neck) throw new RangeError(shoulders);
  const wider: number = (hem !== null ? BOB : roots.count) / count;
  for (let i: number = 0; i < radii.length; ++i) radii[i]! *= wider;
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: count,
    strands,
    create: (blend: IHumanHairBlend | null = null): IAutoMovieMesh =>
      emitHumanHairRibbons(strands, shade, centre, blend),
  };
}

/**
 * Waver of the hairline, metres, `hairline_distance` of the source: two crossed
 * sines of 1.15 and 0.62 mm over the forehead's width.
 */
function waver(point: AutoMovieVector3Tuple, centre: AutoMovieVector3Tuple): number {
  const x: number = 1000 * (point[2] - centre[2]);
  const y: number = 1000 * (point[1] - centre[1]);
  const z: number = 1000 * (point[0] - centre[0]);
  return 0.00115 * Math.sin(0.14 * x + 0.09 * z) +
    0.00062 * Math.sin(0.52 * y - 0.46 * z);
}

/**
 * Points of a hair. HumanGenProc gives 3 to a hair under 8.5 mm, 5 under 18, 7
 * under 40 and 10 beyond, and Humanoit 24 to a hair of a bob. A coil takes the
 * 7 of one bend for each turn, up to 64.
 */
function countPoints(length: number, helix: IHumanHairHelix | null, bob: boolean): number {
  const least: number = bob ? 24 : length < 0.0085 ? 3 : length < 0.018 ? 5 : length < 0.04 ? 7 : 10;
  if (helix === null) return least;
  const turns: number = length / (bob ? helix.pitch : Math.hypot(helix.pitch, 2 * Math.PI * helix.radius));
  return Math.min(64, Math.max(least, Math.ceil(7 * turns)));
}

/** Follicles per square metre, the source's 0.82 per square millimetre. */
const DENSITY: number = 0.82e6;

/** Hairs of a bob, the density of `settings` in Humanoit's curves.js. */
const BOB: number = 12_000;

/** Vertices of one cut, the most that Humanoit admits: 20,000 hairs of 24 points. */
const VERTICES: number = 2 * 24 * 20_000;
