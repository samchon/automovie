/**
 * Pixel layout of one brow's hair image.
 *
 * Source: `brow_atlas` in CharBaby's blender/brow_atlas.py at 047e164d (MIT,
 * Copyright (c) 2026 charbaby contributors), which stacks both sides' six
 * bands in an image of 1024 by 512 pixels. Each side keeps its own half here,
 * so the two can differ in colour and density.
 */
export const HUMAN_BROW_ATLAS: {
  /** Image columns, the nose end first. */
  readonly width: number;

  /** Image rows. Drawing uses twice as many. */
  readonly height: number;

  /** Drawn rows of each strip's band, its lowest strip and roots first. */
  readonly band: number;

  /** Empty drawn rows at both edges of a band. */
  readonly pad: number;
} = Object.freeze({ width: 1024, height: 256, band: 85, pad: 4 });
