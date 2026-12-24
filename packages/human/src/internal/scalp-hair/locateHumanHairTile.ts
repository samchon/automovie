import { HUMAN_HAIR_TILES } from "./HUMAN_HAIR_TILES";

/**
 * Place in the picture of the tiles.
 *
 * @param tile Tile, from the densest.
 * @param u Share across it.
 * @param v Share along it from the roots.
 * @returns Texture coordinates.
 */
export function locateHumanHairTile(
  tile: number,
  u: number,
  v: number,
): readonly [number, number] {
  const { size, across, down, gap }: typeof HUMAN_HAIR_TILES = HUMAN_HAIR_TILES;
  const width: number = Math.floor(size / across);
  const height: number = size / down;
  return [
    (width * (tile % across) + gap + 0.5 + u * (width - 2 * gap - 1)) / size,
    (height * Math.floor(tile / across) + gap + 0.5 + v * (height - 2 * gap - 1)) / size,
  ];
}
