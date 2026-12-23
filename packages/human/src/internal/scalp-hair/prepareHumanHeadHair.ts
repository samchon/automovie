import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { dressHumanHair } from "../hair-style/dressHumanHair";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import { HUMAN_HAIR_HELICES } from "./HUMAN_HAIR_HELICES";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairCut } from "./IHumanHairCut";
import type { IHumanHairEar } from "./IHumanHairEar";
import type { IHumanHairHelix } from "./IHumanHairHelix";
import type { IHumanHairRoots } from "./IHumanHairRoots";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";
import type { IHumanPickedHairRoots } from "./IHumanPickedHairRoots";
import type { IHumanScalpHair } from "./IHumanScalpHair";
import { coverHumanHair } from "./coverHumanHair";
import { fillHumanHair } from "./fillHumanHair";
import { growHumanHair } from "./growHumanHair";
import { hangHumanHair } from "./hangHumanHair";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanHairEars } from "./listHumanHairEars";
import { listHumanScalpHairRefusals } from "./listHumanScalpHairRefusals";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairShell } from "./prepareHumanHairShell";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { reachHumanHair } from "./reachHumanHair";
import { shadeHumanHair } from "./shadeHumanHair";
import { showHumanScalp } from "./showHumanScalp";
import { spreadHumanHairUndercoat } from "./spreadHumanHairUndercoat";
import { standHumanHair } from "./standHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A crop and a short cut take the stages of HumanGenProc's
 * crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT): follicles at 0.82
 * per square millimetre inside a hairline that wavers, combed and locked. Of
 * the follicles a cut takes as many as its budget of vertices holds, a leading
 * share as the source's portrait pass takes every second, and widens their
 * hair by as much. A bob, and a crop too long to lie where it is combed, falls
 * from its part as charbaby's does and takes its follicles where they show, and a crop that
 * stands rises in that repository's tufts. A style given as data goes to
 * `dressHumanHair` with the same follicles and budget.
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
  const design: IAutoMovieHumanHairDesign | null = typeof hair.style === "object" ? hair.style : null;
  const hem: number | null = hair.style === "bob"
    ? centre[1] + cranium.height - length
    : null;
  const shoulders: string = `hair.length ${hair.length} mm reaches the shoulders.`;
  if (hem !== null && hem < cranium.neck) throw new RangeError(shoulders);

  const parted: { readonly hem: number } | { readonly length: number } | null = hem !== null
    ? { hem }
    : hair.style === "crop" && reachHumanHair(length, helix) > FALLING ? { length } : null;
  const line: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(skin, hair.hairline, centre[1]);
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin,
    (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre),
    parted === null && design === null ? DENSITY : PARTED_DENSITY,
  );
  if (hem !== null)
    for (let i: number = 1; i < roots.positions.length; i += 3)
      if (roots.positions[i]! <= hem)
        throw new RangeError(`hair.length ${hair.length} mm cuts the bob above part of its hairline.`);

  const shell: IHumanHairShell = prepareHumanHairShell(cranium);
  const points: number = countPoints(length, helix, hem !== null);
  const room: number = Math.floor(VERTICES / (2 * points));
  const count: number = Math.min(roots.count, room);
  const stands: boolean = hair.style === "crop" && helix === null && length >= BUZZ && length <= STANDING;
  const ears: readonly IHumanHairEar[] = parted === null ? [] : listHumanHairEars(skin, centre);
  const shown = (i: number): number => showHumanScalp(
    roots.positions[3 * i]! - centre[0], roots.positions[3 * i + 1]! - centre[1],
    roots.positions[3 * i + 2]! - centre[2], roots.edges[i]!,
  );
  const strands: IHumanHairStrands = design !== null
    ? dressHumanHair(design, skin, cranium, shell, roots, shown, VERTICES, length, helix)
    : parted !== null
    ? spreadHumanHairUndercoat(
      fillHumanHair(
        roots, count, shown, centre,
        (picked: IHumanPickedHairRoots): IHumanHairStrands =>
          hangHumanHair(cranium, shell, ears, picked, roots.count, points, parted, helix),
      ),
      shell, centre,
    )
    : stands ? standHumanHair(cranium, shell, roots, count, points, length) : growHumanHair(
      cranium, shell, roots, count,
      { style: hair.style as IHumanHairCut["style"], length, helix, points },
    );
  const { positions }: IHumanHairStrands = strands;
  // A longer cut would lie on shoulders that move apart from the head.
  for (let i: number = 1; design === null && i < positions.length; i += 3)
    if (positions[i]! < cranium.neck) throw new RangeError(shoulders);
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: strands.count,
    strands,
    shade,
    create: (blend: IHumanHairBlend | null = null): IHumanHairCover =>
      coverHumanHair(strands, shade, centre, blend),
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
 * under 40 and 10 beyond, and charbaby 24 to a hair of a bob. A coil takes the
 * 7 of one bend for each turn, up to 64.
 */
function countPoints(length: number, helix: IHumanHairHelix | null, bob: boolean): number {
  const least: number = bob ? 24 : length < 0.0085 ? 3 : length < 0.018 ? 5 : length < 0.04 ? 7 : 10;
  if (helix === null) return least;
  const turns: number = length / (bob ? helix.pitch : Math.hypot(helix.pitch, 2 * Math.PI * helix.radius));
  return Math.min(64, Math.max(least, Math.ceil(7 * turns)));
}

/** Shortest crop that stands in tufts, the source's limit of three points, metres. */
const BUZZ: number = 0.0085;

/** Longest crop that stands, by the contract, metres. */
const STANDING: number = 0.030;

/** Longest hair that lies as combed, 22 + 11 + 10 + 4 mm of the source's profile 4, metres. */
const FALLING: number = 0.047;

/** Follicles per square metre, the source's 0.82 per square millimetre. */
const DENSITY: number = 0.82e6;

/** Follicles per square metre of parted hair, about charbaby's 125,000 on a grown scalp. */
const PARTED_DENSITY: number = 2e6;

/** Vertices of one cut, the most that Humanoit admits: 20,000 hairs of 24 points. */
const VERTICES: number = 2 * 24 * 20_000;
