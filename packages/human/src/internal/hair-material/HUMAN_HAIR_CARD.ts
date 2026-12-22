/**
 * Pixel layout of a body card's tile.
 *
 * Source: `tile_rect` in any-hair's native/src/card_geometry.cpp at 9279ff132f
 * (Apache-2.0, Copyright 2026 baitouwuya) at its default 1024 pixel atlas of six tiles. Tile 2 spans
 * columns 341 to 511 and keeps an 8 pixel gutter on every side. The image
 * holds that tile alone.
 */
export const HUMAN_HAIR_CARD: {
  /** Image columns. */
  readonly width: number;

  /** Image rows, the root first. */
  readonly height: number;

  /** Empty pixels on every side of the strands. */
  readonly gutter: number;
  /** Final share over which a fibre loses opacity. */
  readonly fade: number;
} = Object.freeze({ width: 171, height: 1024, gutter: 8, fade: 0.18 });
