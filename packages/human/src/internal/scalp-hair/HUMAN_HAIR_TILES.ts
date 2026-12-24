/**
 * Layout of the six tiles that all cards of a cut share, texels.
 *
 * A card of 25 mm has a texel for each 0.04 mm, where a picture of its own for each
 * card had 0.4.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0), `tile_rect`:
 *   six tiles and their gap of a 128th. They stand side by side there and in two rows
 *   here, which gives a hair twice the texels across.
 */
export const HUMAN_HAIR_TILES: {
  readonly size: number;
  readonly across: number;
  readonly down: number;
  readonly gap: number;
} = { size: 2048, across: 3, down: 2, gap: 16 };
