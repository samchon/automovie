import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { bakeHumanHairAtlas } from "./bakeHumanHairAtlas";
import { colourHumanHair } from "./colourHumanHair";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { groupHumanHair } from "./groupHumanHair";
import { layHumanHairCards } from "./layHumanHairCards";
import { measureHumanHairOutside } from "./measureHumanHairOutside";

/**
 * Cover a cut with cards baked from its own hairs.
 *
 * There are four groups for the root of the number of hairs, at most 960, over
 * 30,000 vertices. Single hairs stay where a card fails. They are the short ones along the hairline and the loose ones over the
 * locks. Hair that lies or stands by itself has no locks and stays single.
 *
 * Seen from outside the cut has the colour of its swatch.
 *
 * @reference Humanoit src/hair-studio/locks/cluster.js at ab8ca9cf (MIT),
 *   `clusterLocks`, and cards.js, `buildCards`: the number of groups and vertices.
 *
 * @param strands Hair of the cut.
 * @param shade Light that reaches it.
 * @param centre Middle of the head, figure metres.
 * @param blend Pigmented strands of a mixture, null for a single colour.
 */
export function coverHumanHair(
  strands: IHumanHairStrands,
  shade: IHumanHairShade,
  centre: AutoMovieVector3Tuple,
  blend: IHumanHairBlend | null,
): IHumanHairCover {
  const shades: Float32Array = colourHumanHair(strands, shade.sky, null);
  const outside: number = measureHumanHairOutside(strands, shades, centre);
  const colours: Float32Array = (blend === null ? shades : colourHumanHair(strands, shade.sky, blend))
    .map((value: number): number => Math.min(1, value / outside));
  const every: Uint32Array = Uint32Array.from({ length: strands.count }, (_: unknown, i: number): number => i);
  const { locks }: IHumanHairStrands = strands;
  if (locks === undefined)
    return { cards: null, ribbons: emitHumanHairRibbons(strands, shade, centre, colours, every) };
  const hung: number[] = [...every].filter((hair: number): boolean => locks.singles[hair] === 0);
  const cards: IHumanHairCard[] = layHumanHairCards(
    strands,
    groupHumanHair(strands, locks, hung, Math.min(960, Math.floor(4 * Math.sqrt(hung.length)))),
    centre,
    VERTICES,
  );
  // Long hair has more to draw and would show the texels of an image for a short cut.
  const area: number = cards.reduce((sum: number, { width, length }: IHumanHairCard): number => sum + width * length, 0);
  const atlas: IHumanHairAtlas = bakeHumanHairAtlas(strands, colours, shade.sky, cards, area > AREA ? 2 * SIZE : SIZE);
  return {
    cards: { mesh: emitHumanHairCards(strands, shade, centre, cards, atlas), atlas },
    ribbons: emitHumanHairRibbons(
      strands, shade, centre, colours, every.filter((hair: number): boolean => locks.singles[hair] === 1),
    ),
  };
}

/** Vertices of all cards. */
const VERTICES: number = 30_000;

/** Edge of the atlas of a short cut, texels. */
const SIZE: number = 2048;

/**
 * Cards of a short cut, square metres. A picture has an eighth of the texels along
 * a hair, so these take a texel of 0.4 mm across.
 */
const AREA: number = 8 * (0.0004 * SIZE) ** 2;
