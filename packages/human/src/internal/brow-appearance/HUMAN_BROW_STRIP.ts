/**
 * Grid of the card strips that carry one brow.
 *
 * Source: `build_3d_lashes_and_brows` in CharBaby's blender/build_lashes_brows.py
 * at 047e164d (MIT, Copyright (c) 2026 charbaby contributors).
 */
export const HUMAN_BROW_STRIP: {
  /** Overlapping strips, the lowest first. */
  readonly layers: number;

  /** Vertices up a strip, the hair roots first. */
  readonly rows: number;

  /** Vertices along a strip, the nose end first. */
  readonly columns: number;
} = Object.freeze({ layers: 6, rows: 4, columns: 18 });
