import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import type { IHumanHairTile } from "./IHumanHairTile";
import { faceHumanHair } from "./faceHumanHair";
import { toneHumanHair } from "./toneHumanHair";

/**
 * Emit the strips of a cut as one mesh over its pictures.
 *
 * The strips are blended, and nothing sorts them while they are drawn. So the buried ones
 * and those that stand on edge come first and the ones that lie open come last. The light
 * falls on the way out of the head and not on the flat of a strip, so that it passes from
 * one strip into the next. A strip is wound both ways, so no renderer turns that way on a
 * back that shows.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the order, the normals and
 *   the colour of the cards of its portrait, without the light that it paints on them
 *
 * @param cards Strips in the order of the pictures.
 * @param atlas Their pictures.
 * @param centre Middle of the head, figure metres.
 */
export function emitHumanHairCards(
  cards: readonly IHumanHairLockCard[],
  atlas: Pick<IHumanHairAtlas, "size" | "tiles">,
  centre: AutoMovieVector3Tuple,
): IAutoMovieMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const order: number[] = cards.map(
    (_: IHumanHairLockCard, i: number): number => i,
  );
  const depths: number[] = cards.map((card: IHumanHairLockCard): number =>
    rank(card, centre),
  );
  for (
    const i of
    order.sort(
      (a: number, b: number): number => depths[a]! - depths[b]! || a - b,
    )
  ) {
    const { rows, rails, columns, along }: IHumanHairLockCard = cards[i]!;
    const { x, y, width, height }: IHumanHairTile = atlas.tiles[i]!;
    const own: number = 1.18 * 1.14 * (1 +
      0.02 * AutoMovieGeometryMath.sin(27.81 * i)) /
      HUMAN_HAIR_BRIGHTEST;
    rows.forEach((row: number, r: number): void => {
      const light: number = own * toneHumanHair(along[row]!);
      for (let column: number = 0; column < columns; ++column) {
        const at: number = 3 * (columns * row + column);
        const vertex: number = positions.length / 3;
        positions.push(rails[at]!, rails[at + 1]!, rails[at + 2]!);
        normals.push(
          ...faceHumanHair(rails[at]! - centre[0], rails[at + 1]! - centre[1], rails[at + 2]! - centre[2]),
        );
        colors.push(light, light, light);
        uvs.push(
          (x + width * column / (columns - 1)) / atlas.size,
          (y + height * along[row]!) / atlas.size,
        );
        if (r === 0 || column === 0) continue;
        const [a, b, c]: number[] = [
          vertex - columns - 1,
          vertex - columns,
          vertex - 1,
        ];
        indices.push(a!, b!, c!, b!, vertex, c!, a!, c!, b!, b!, c!, vertex);
      }
    });
  }
  return { positions, indices, normals, uvs, colors, skin: null };
}

/**
 * Mean distance of a strip from the middle of the head, below it from its axis, metres.
 * A piece that faces out counts as farther by up to a radius of the head.
 */
function rank(
  { rows, rails, columns }: IHumanHairLockCard,
  centre: AutoMovieVector3Tuple,
): number {
  const rail = (row: number, column: number): AutoMovieVector3Tuple => {
    const at: number = 3 * (columns * row + column);
    return [
      rails[at]! - centre[0],
      rails[at + 1]! - centre[1],
      rails[at + 2]! - centre[2],
    ];
  };
  let sum: number = 0;
  for (let r: number = 1; r < rows.length; ++r) {
    const [a, b]: AutoMovieVector3Tuple[] = [
      rail(rows[r - 1]!, 0),
      rail(rows[r - 1]!, columns - 1),
    ];
    const [c, d]: AutoMovieVector3Tuple[] = [
      rail(rows[r]!, 0),
      rail(rows[r]!, columns - 1),
    ];
    const across: number[] = [0, 1, 2].map(
      (k: number): number => a![k]! - b![k]!,
    );
    const down: number[] = [0, 1, 2].map(
      (k: number): number => (c![k]! + d![k]! - a![k]! - b![k]!) / 2,
    );
    const middle: number[] = [0, 1, 2].map(
      (k: number): number => (a![k]! + b![k]! + c![k]! + d![k]!) / 4,
    );
    middle[1] = Math.max(0, middle[1]!);
    const cross: number[] = [
      across[1]! * down[2]! - across[2]! * down[1]!,
      across[2]! * down[0]! - across[0]! * down[2]!,
      across[0]! * down[1]! - across[1]! * down[0]!,
    ];
    const distance: number = AutoMovieGeometryMath.hypot(
      middle[0]!,
      middle[1]!,
      middle[2]!,
    );
    const facing: number = Math.abs(cross[0]! * middle[0]! + cross[1]! * middle[1]! + cross[2]! * middle[2]!) /
      (distance * AutoMovieGeometryMath.hypot(cross[0]!, cross[1]!, cross[2]!) ||
        1);
    sum += distance + 0.076 * facing;
  }
  return sum / (rows.length - 1);
}
