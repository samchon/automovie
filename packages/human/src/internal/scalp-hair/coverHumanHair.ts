import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairBed } from "./IHumanHairBed";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairStrip } from "./IHumanHairStrip";
import { colourHumanHair } from "./colourHumanHair";
import { drawHumanHairTiles } from "./drawHumanHairTiles";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { gridHumanHair } from "./gridHumanHair";
import { measureHumanHairOutside } from "./measureHumanHairOutside";
import { pickHumanHairStrips } from "./pickHumanHairStrips";
import { spaceHumanHairCards } from "./spaceHumanHairCards";

/**
 * Cover a cut with cards that share a few tiles of hair.
 *
 * Single hairs stay where a card fails: the short ones along the hairline, those
 * beside the part and the loose ones over the locks. Hair that lies or stands by
 * itself has no locks and stays single.
 *
 * Seen from outside the cut has the colour of its swatch. A mixture is in the tiles,
 * hair by hair, and in the single hairs.
 *
 * @param strands Hair of the cut.
 * @param shade Light that reaches it.
 * @param centre Middle of the head, figure metres.
 * @param shell Skin of the head, null where the hair needs no clearance.
 * @param blend Pigmented strands of a mixture, null for a single colour.
 */
export function coverHumanHair(
  strands: IHumanHairStrands,
  shade: IHumanHairShade,
  centre: AutoMovieVector3Tuple,
  shell: IHumanHairShell | null,
  blend: IHumanHairBlend | null,
): IHumanHairCover {
  const shades: Float32Array = colourHumanHair(strands, shade.sky, null);
  const outside: number = measureHumanHairOutside(strands, shades, centre);
  const over = (colours: Float32Array): Float32Array =>
    colours.map((value: number): number => Math.min(1, value / outside));
  const colours: Float32Array = over(
    blend === null ? shades : colourHumanHair(strands, shade.sky, blend),
  );
  const every: number[] = Array.from(
    { length: strands.count },
    (_: unknown, i: number): number => i,
  );
  const { locks }: IHumanHairStrands = strands;
  if (locks === undefined)
    return { cards: null, ribbons: emitHumanHairRibbons(strands, shade, centre, colours, every) };
  const hung: number[] = every.filter(
    (hair: number): boolean => locks.singles[hair] === 0,
  );
  const ribbons: IHumanHairCover["ribbons"] = emitHumanHairRibbons(
    strands,
    shade,
    centre,
    colours,
    every.filter((hair: number): boolean => locks.singles[hair] === 1),
  );
  const plain: Float32Array = over(shades);
  const bed: IHumanHairBed = {
    strands,
    locks,
    centre,
    shell,
    colours: plain,
    field: gridHumanHair(strands, hung, locks.sides, shade.tilts, plain),
    pitch: spaceHumanHairCards(strands, locks, hung),
  };
  const strips: readonly IHumanHairStrip[] = pickHumanHairStrips(
    bed,
    hung,
    shade.sky,
  );
  return strips.length === 0
    ? { cards: null, ribbons }
    : {
        cards: {
          mesh: emitHumanHairCards(strips),
          atlas: drawHumanHairTiles(blend),
        },
        ribbons,
      };
}
