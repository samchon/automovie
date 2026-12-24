import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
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
import { isHumanHairParted } from "./isHumanHairParted";
import { isHumanHairlineShaped } from "./isHumanHairlineShaped";
import { listHumanHairEars } from "./listHumanHairEars";
import { plantHumanHairRoots } from "./plantHumanHairRoots";
import { prepareHumanHairShell } from "./prepareHumanHairShell";
import { prepareHumanHairline } from "./prepareHumanHairline";
import { settleHumanHairCoat } from "./settleHumanHairCoat";
import { settleHumanScalpHair } from "./settleHumanScalpHair";
import { shadeHumanHair } from "./shadeHumanHair";
import { showHumanScalp } from "./showHumanScalp";
import { standHumanHair } from "./standHumanHair";
import { trimHumanHair } from "./trimHumanHair";

/**
 * Grow one authored cut on a generated head, for every consumer of it.
 *
 * A crop and a short cut have on a full head follicles at 0.82 per square
 * millimetre, each a few hairs wide, inside a hairline that wavers, combed and
 * locked. Of the follicles a cut takes as many as its budget of vertices holds, a
 * leading share, and widens their hair by as much. A bob, and a crop too long to lie
 * where it is combed, falls from its part and takes its follicles where they show,
 * and a crop that stands rises in tufts. A style given as data goes to
 * `dressHumanHair` with the same follicles and budget.
 *
 * A cut that does not fit the head is grown all the same and named: one that
 * reaches the shoulders passes through them, and hair rooted under the level of a
 * bob keeps a short fall.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e
 *   (MIT), `extract` and `build_sampled`: the stages, the density, and a share
 *   of the follicles, there every second.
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
  const { hair }: ReturnType<typeof settleHumanScalpHair> = settleHumanScalpHair(
    authored,
  );
  if (hair.length === 0) return null;
  const findings: IHumanAppearanceFinding[] = [];
  if (!isHumanHairlineShaped(hair.hairline))
    throw new Error("Expected a hairline with a boundary.");
  const helix: IHumanHairHelix | null = HUMAN_HAIR_HELICES[hair.curl]!;
  const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
  const centre: AutoMovieVector3Tuple = cranium.centre;
  const length: number = hair.length / 1000;
  const design: IAutoMovieHumanHairDesign | null = typeof hair.style === "object"
    ? hair.style
    : null;
  const hem: number | null = hair.style === "bob"
    ? centre[1] + cranium.height - length
    : null;
  const parted: { readonly hem: number } | { readonly length: number } | null = hem !== null
    ? { hem }
    : isHumanHairParted(hair)
      ? { length }
      : null;
  const share: number = (hair.density ?? FULL_DENSITY) / FULL_DENSITY;
  const line: ReturnType<typeof prepareHumanHairline> = prepareHumanHairline(
    skin,
    hair.hairline,
    centre[1],
    (hair.recession ?? 0) / 1000,
  );
  const roots: IHumanHairRoots = plantHumanHairRoots(
    skin,
    (point: AutoMovieVector3Tuple): number => line(point) + waver(point, centre),
    share * (parted === null && design === null ? DENSITY : PARTED_DENSITY),
  );
  if (
    hem !== null &&
    roots.positions.some((
    value: number,
    i: number,
  ): boolean => i % 3 === 1 && value <= hem)
  )
    findings.push({
      path: "hair.length",
      reason: `${hair.length} mm cuts the bob above part of its hairline. The hair rooted under the cut keeps a short fall.`,
    });

  const shell: IHumanHairShell = prepareHumanHairShell(cranium);
  const points: number = countPoints(length, helix, hem !== null);
  const room: number = Math.floor(VERTICES / (2 * points));
  const count: number = Math.min(roots.count, room);
  const stands: boolean = hair.style === "crop" &&
    helix === null &&
    length >= BUZZ &&
    length <= STANDING;
  const ears: readonly IHumanHairEar[] = parted === null
    ? []
    : listHumanHairEars(skin, centre);
  const shown = (i: number): number => showHumanScalp(
    roots.positions[3 * i]! - centre[0],
    roots.positions[3 * i + 1]! - centre[1],
    roots.positions[3 * i + 2]! - centre[2],
    roots.edges[i]!,
  );
  const strands: IHumanHairStrands = settleHumanHairCoat(
    design !== null
      ? dressHumanHair(
          design,
          skin,
          cranium,
          shell,
          roots,
          VERTICES,
          length,
          helix,
          share,
        )
      : parted !== null
        ? fillHumanHair(
            roots,
            count,
            shown,
            centre,
            Math.min(1, share),
            (picked: IHumanPickedHairRoots): IHumanHairStrands =>
              hangHumanHair(
                cranium,
                shell,
                ears,
                picked,
                points,
                parted,
                helix,
                (hair.lift ?? LIFT) / 1000,
              ),
          )
        : stands
          ? standHumanHair(
              cranium,
              shell,
              roots,
              count,
              roots.count * PARTED_DENSITY / DENSITY,
              points,
              length,
            )
          : growHumanHair(cranium, shell, roots, count, {
              style: hair.style as IHumanHairCut["style"],
              length,
              helix,
              points,
            }),
    shell,
    centre,
  );
  const { positions }: IHumanHairStrands = strands;
  // The laws bend a hair after its length is set, and hair under other hair moves
  // out. Both lengthen its way, so hair of one length is cut to it last.
  if (design === null && hem === null)
    for (let at: number = 0; at < positions.length; at += 3 * strands.points)
      trimHumanHair(positions.subarray(at, at + 3 * strands.points), length);
  // Only a style given as data knows the body under the head.
  if (
    design === null &&
    positions.some((value: number, i: number): boolean => i % 3 === 1 && value < cranium.neck)
  )
    findings.push({ path: "hair.length", reason: `${hair.length} mm reaches the shoulders, and the hair passes through them.` });
  const shade: IHumanHairShade = shadeHumanHair(strands, centre);
  return {
    generation: skin.bodyMesh,
    guides: strands.count,
    findings,
    strands,
    shade,
    create: (blend: IHumanHairBlend | null = null): IHumanHairCover =>
      coverHumanHair(strands, shade, centre, shell, blend),
  };
}

/**
 * Waver of the hairline, metres, `hairline_distance` of the source: two crossed
 * sines of 1.15 and 0.62 mm over the forehead's width.
 */
function waver(
  point: AutoMovieVector3Tuple,
  centre: AutoMovieVector3Tuple,
): number {
  const x: number = 1000 * (point[2] - centre[2]);
  const y: number = 1000 * (point[1] - centre[1]);
  const z: number = 1000 * (point[0] - centre[0]);
  return 0.00115 * Math.sin(0.14 * x + 0.09 * z) +
    0.00062 * Math.sin(0.52 * y - 0.46 * z);
}

/**
 * Points of a hair: 3 under 8.5 mm, 5 under 18, 7 under 40 and 10 beyond, and 24
 * in a bob. A coil takes the 7 of one bend for each turn, up to 64.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e
 *   (MIT): the points by length.
 * @reference Humanoit src/hair-studio/curves.js at ab8ca9cf (MIT), `N`: the 24 points.
 */
function countPoints(
  length: number,
  helix: IHumanHairHelix | null,
  bob: boolean,
): number {
  const least: number = bob
    ? 24
    : length < 0.0085
      ? 3
      : length < 0.018
        ? 5
        : length < 0.04
          ? 7
          : 10;
  if (helix === null) return least;
  const turns: number = length /
    (bob ? helix.pitch : Math.hypot(helix.pitch, 2 * Math.PI * helix.radius));
  return Math.min(64, Math.max(least, Math.ceil(7 * turns)));
}

/** Shortest crop that stands in tufts, the source's limit of three points, metres. */
const BUZZ: number = 0.0085;

/** Longest crop that stands, by the contract, metres. */
const STANDING: number = 0.030;

/** Follicles per square metre, the source's 0.82 per square millimetre. */
const DENSITY: number = 0.82e6;

/**
 * Hairs on a square centimetre of a full head.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT): its
 *   125,000 hairs of a head, about this density on a grown scalp.
 */
const FULL_DENSITY: number = 200;

/**
 * Thickness of the hair over the crown, millimetres.
 *
 * @reference charbaby src/charbaby/hair/length_matrix_comb.py at 047e164d (MIT),
 *   `loft_max`: its least value.
 */
const LIFT: number = 16;

/** Follicles per square metre of parted hair, one for each hair of a full head. */
const PARTED_DENSITY: number = 2e6;

/**
 * Vertices of one cut.
 *
 * @reference Humanoit src/hair-studio/curves.js at ab8ca9cf (MIT): the most that it
 *   admits, 20,000 hairs of 24 points.
 */
const VERTICES: number = 2 * 24 * 20_000;
